import { Router } from "express";
import { z } from "zod";
import { LEAVE_TYPES } from "../constants.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { balanceFieldNames } from "../lib/leave.js";
import { balanceSummary, db, publicUser, serializeDocument } from "../db.js";
import { hydrateLeaveRequests } from "../store.js";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("admin"));

const balanceSchema = z.object(Object.fromEntries(LEAVE_TYPES.map((type) => [type, z.number().int().min(0).max(365)])));
const reviewSchema = z.object({ note: z.string().trim().max(500).optional().default("") });
const idSchema = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/, "The supplied identifier is invalid.");

adminRouter.get("/overview", async (_req, res, next) => {
  try {
    const requestCollection = db.collection("leaveRequests");
    const [employeeSnapshot, pending, approved, rejected, recentSnapshot] = await Promise.all([
      db.collection("users").where("role", "==", "employee").get(),
      requestCollection.where("status", "==", "pending").count().get(),
      requestCollection.where("status", "==", "approved").count().get(),
      requestCollection.where("status", "==", "rejected").count().get(),
      requestCollection.orderBy("createdAt", "desc").limit(6).get(),
    ]);
    const recentRequests = await hydrateLeaveRequests(recentSnapshot.docs);
    return res.json({
      stats: {
        totalEmployees: employeeSnapshot.docs.filter((employee) => employee.get("active") === true).length,
        pending: pending.data().count,
        approved: approved.data().count,
        rejected: rejected.data().count,
      },
      recentRequests,
    });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get("/employees", async (req, res, next) => {
  try {
    const query = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";
    const employeeSnapshot = await db.collection("users").where("role", "==", "employee").get();
    const employees = employeeSnapshot.docs
      .filter((employee) => {
        if (employee.get("active") !== true) return false;
        if (!query) return true;
        const searchText = `${employee.get("name")} ${employee.get("email")} ${employee.get("department")}`.toLowerCase();
        return searchText.includes(query.toLowerCase());
      })
      .sort((left, right) => left.get("name").localeCompare(right.get("name")))
      .slice(0, 200);
    const balanceSnapshots = employees.length
      ? await db.getAll(...employees.map((employee) => db.collection("leaveBalances").doc(employee.id)))
      : [];
    const byUser = new Map(balanceSnapshots.filter((balance) => balance.exists).map((balance) => [balance.id, serializeDocument(balance)]));
    return res.json({
      employees: employees.map((employee) => {
        const user = publicUser(serializeDocument(employee));
        const balance = byUser.get(employee.id);
        return { ...user, balance: balance ? balanceSummary(balance) : null };
      }),
    });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/employees/:userId/balance", async (req, res, next) => {
  try {
    const userId = idSchema.parse(req.params.userId);
    const entitlements = balanceSchema.parse(req.body);
    const userRef = db.collection("users").doc(userId);
    const balanceRef = db.collection("leaveBalances").doc(userId);
    let updatedBalance;
    await db.runTransaction(async (transaction) => {
      const [employee, balance] = await Promise.all([transaction.get(userRef), transaction.get(balanceRef)]);
      if (!employee.exists || employee.get("role") !== "employee" || employee.get("active") !== true) {
        const error = new Error("Employee not found.");
        error.statusCode = 404;
        throw error;
      }
      if (!balance.exists) {
        const error = new Error("Employee leave balance was not found.");
        error.statusCode = 404;
        throw error;
      }

      const data = balance.data();
      for (const type of LEAVE_TYPES) {
        const { used } = balanceFieldNames(type);
        if (entitlements[type] < data[used]) {
          const error = new Error(`${type[0].toUpperCase()}${type.slice(1)} balance cannot be lower than days already used.`);
          error.statusCode = 400;
          throw error;
        }
      }

      updatedBalance = { ...data, ...entitlements, updatedAt: new Date() };
      transaction.update(balanceRef, { ...entitlements, updatedAt: updatedBalance.updatedAt });
    });
    return res.json({ balance: balanceSummary(updatedBalance) });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/leaves/:leaveId/approve", async (req, res, next) => {
  try {
    const leaveId = idSchema.parse(req.params.leaveId);
    const { note } = reviewSchema.parse(req.body || {});
    const leaveRef = db.collection("leaveRequests").doc(leaveId);
    await db.runTransaction(async (transaction) => {
      const requestSnapshot = await transaction.get(leaveRef);
      if (!requestSnapshot.exists || requestSnapshot.get("status") !== "pending") {
        const error = new Error("This request has already been reviewed or does not exist.");
        error.statusCode = 404;
        throw error;
      }

      const leave = requestSnapshot.data();
      const balanceRef = db.collection("leaveBalances").doc(leave.employee);
      const balanceSnapshot = await transaction.get(balanceRef);
      const { used } = balanceFieldNames(leave.type);
      const balance = balanceSnapshot.data();
      if (!balanceSnapshot.exists || balance[leave.type] - balance[used] < leave.requestedDays) {
        const error = new Error("The employee no longer has enough leave balance to approve this request.");
        error.statusCode = 409;
        throw error;
      }

      const now = new Date();
      transaction.update(balanceRef, { [used]: balance[used] + leave.requestedDays, updatedAt: now });
      transaction.update(leaveRef, {
        status: "approved",
        reviewedBy: req.user._id,
        reviewedAt: now,
        reviewerNote: note,
        updatedAt: now,
      });
    });
    const [updatedLeave] = await hydrateLeaveRequests([await leaveRef.get()]);
    return res.json({ leave: updatedLeave });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch("/leaves/:leaveId/reject", async (req, res, next) => {
  try {
    const leaveId = idSchema.parse(req.params.leaveId);
    const { note } = reviewSchema.parse(req.body || {});
    const leaveRef = db.collection("leaveRequests").doc(leaveId);
    await db.runTransaction(async (transaction) => {
      const leave = await transaction.get(leaveRef);
      if (!leave.exists || leave.get("status") !== "pending") {
        const error = new Error("This request has already been reviewed or does not exist.");
        error.statusCode = 404;
        throw error;
      }
      const now = new Date();
      transaction.update(leaveRef, {
        status: "rejected",
        reviewedBy: req.user._id,
        reviewedAt: now,
        reviewerNote: note,
        updatedAt: now,
      });
    });
    const [leave] = await hydrateLeaveRequests([await leaveRef.get()]);
    return res.json({ leave });
  } catch (error) {
    return next(error);
  }
});
