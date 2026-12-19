import { Router } from "express";
import { z } from "zod";
import { LEAVE_TYPES } from "../constants.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { balanceSummary, db, serializeDocument } from "../db.js";
import { getBalance, hydrateLeaveRequests } from "../store.js";
import { countBusinessDays } from "../lib/leave.js";

export const leavesRouter = Router();
leavesRouter.use(requireAuth);

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value) => {
  if (!datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const applicationSchema = z.object({
  type: z.enum(LEAVE_TYPES),
  startDate: z.string().refine(isValidDate, "Enter a valid start date."),
  endDate: z.string().refine(isValidDate, "Enter a valid end date."),
  reason: z.string().trim().min(5).max(1000),
}).refine((value) => value.endDate >= value.startDate, { message: "End date must be on or after start date." })
  .refine((value) => value.startDate >= new Date().toISOString().slice(0, 10), { message: "Leave cannot start in the past." })
  .refine((value) => countBusinessDays(value.startDate, value.endDate) > 0, { message: "Select at least one weekday." })
  .refine((value) => countBusinessDays(value.startDate, value.endDate, 91) <= 90, { message: "A request cannot exceed 90 business days." });

leavesRouter.get("/balance", requireRole("employee"), async (req, res, next) => {
  try {
    const balance = await getBalance(req.user._id);
    if (!balance) return res.status(404).json({ message: "Your leave balance has not been set up." });
    return res.json({ balance: balanceSummary(balance) });
  } catch (error) {
    return next(error);
  }
});

leavesRouter.get("/", async (req, res, next) => {
  try {
    const requestCollection = db.collection("leaveRequests");
    const snapshot = req.user.role === "admin"
      ? await requestCollection.orderBy("createdAt", "desc").limit(200).get()
      : await requestCollection.where("employee", "==", req.user._id).get();
    const recent = snapshot.docs
      .sort((left, right) => right.get("createdAt").toMillis() - left.get("createdAt").toMillis())
      .slice(0, 200);
    const leaves = await hydrateLeaveRequests(recent);
    return res.json({ leaves });
  } catch (error) {
    return next(error);
  }
});

leavesRouter.post("/", requireRole("employee"), async (req, res, next) => {
  try {
    const data = applicationSchema.parse(req.body);
    const requestedDays = countBusinessDays(data.startDate, data.endDate);
    const balance = await getBalance(req.user._id);
    if (!balance) return res.status(404).json({ message: "Your leave balance has not been set up." });
    const usedField = `used${data.type[0].toUpperCase()}${data.type.slice(1)}`;
    if (balance[data.type] - balance[usedField] < requestedDays) {
      return res.status(400).json({ message: `You don't have enough ${data.type} leave available for these dates.` });
    }

    const now = new Date();
    const leaveRef = db.collection("leaveRequests").doc();
    const leaveData = {
      employee: req.user._id,
      ...data,
      startDate: new Date(`${data.startDate}T00:00:00.000Z`),
      endDate: new Date(`${data.endDate}T00:00:00.000Z`),
      requestedDays,
      status: "pending",
      reviewedBy: null,
      reviewedAt: null,
      reviewerNote: "",
      createdAt: now,
      updatedAt: now,
    };
    await leaveRef.create(leaveData);
    const leave = serializeDocument(await leaveRef.get());
    return res.status(201).json({ leave });
  } catch (error) {
    return next(error);
  }
});
