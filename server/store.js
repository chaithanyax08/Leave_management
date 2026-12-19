import { createHash } from "node:crypto";
import { DEFAULT_BALANCES } from "./constants.js";
import { db, publicUser, serializeDocument } from "./db.js";

const users = db.collection("users");
const balances = db.collection("leaveBalances");
const emailIndexes = db.collection("emailIndexes");
const adminSetup = db.collection("adminSetup");
const initialAdminRef = adminSetup.doc("initial-admin");

function emailIndexId(email) {
  return createHash("sha256").update(email).digest("hex");
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function findUserByEmail(email) {
  const index = await emailIndexes.doc(emailIndexId(email)).get();
  if (!index.exists) return null;
  const snapshot = await users.doc(index.get("userId")).get();
  return snapshot.exists ? serializeDocument(snapshot) : null;
}

export async function findUserById(id) {
  const snapshot = await users.doc(id).get();
  return snapshot.exists ? serializeDocument(snapshot) : null;
}

export async function createEmployee(data, passwordHash) {
  const userRef = users.doc();
  const balanceRef = balances.doc(userRef.id);
  const emailRef = emailIndexes.doc(emailIndexId(data.email));
  const now = new Date();
  const user = {
    name: data.name,
    email: data.email,
    passwordHash,
    department: data.department,
    title: data.title || "",
    role: "employee",
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.runTransaction(async (transaction) => {
    const emailSnapshot = await transaction.get(emailRef);
    if (emailSnapshot.exists) throw httpError(409, "An account with that email address already exists.");
    transaction.create(userRef, user);
    transaction.create(emailRef, { userId: userRef.id });
    transaction.create(balanceRef, {
      user: userRef.id,
      ...DEFAULT_BALANCES,
      usedAnnual: 0,
      usedSick: 0,
      usedPersonal: 0,
      createdAt: now,
      updatedAt: now,
    });
  });

  return publicUser(user, userRef.id);
}

export async function createInitialAdmin(data, passwordHash) {
  const userRef = users.doc();
  const emailRef = emailIndexes.doc(emailIndexId(data.email));
  const now = new Date();
  const user = {
    name: data.name,
    email: data.email,
    passwordHash,
    department: "Administration",
    title: "Administrator",
    role: "admin",
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.runTransaction(async (transaction) => {
    const [setupSnapshot, emailSnapshot, adminSnapshot] = await Promise.all([
      transaction.get(initialAdminRef),
      transaction.get(emailRef),
      transaction.get(users.where("role", "==", "admin").limit(1)),
    ]);

    if (setupSnapshot.exists || !adminSnapshot.empty) {
      throw httpError(409, "Initial administrator setup has already been completed.");
    }
    if (emailSnapshot.exists) {
      throw httpError(409, "An account with that email address already exists.");
    }

    transaction.create(userRef, user);
    transaction.create(emailRef, { userId: userRef.id });
    transaction.create(initialAdminRef, { adminId: userRef.id, completedAt: now });
  });

  return publicUser(user, userRef.id);
}

export async function getBalance(userId) {
  const snapshot = await balances.doc(userId).get();
  return snapshot.exists ? serializeDocument(snapshot) : null;
}

export async function hydrateLeaveRequests(snapshots) {
  if (snapshots.length === 0) return [];
  const ids = new Set();
  for (const snapshot of snapshots) {
    const leave = snapshot.data();
    ids.add(leave.employee);
    if (leave.reviewedBy) ids.add(leave.reviewedBy);
  }
  const userSnapshots = await db.getAll(...Array.from(ids, (id) => users.doc(id)));
  const byId = new Map(
    userSnapshots.filter((snapshot) => snapshot.exists)
      .map((snapshot) => [snapshot.id, publicUser(serializeDocument(snapshot))]),
  );

  return snapshots.map((snapshot) => {
    const leave = serializeDocument(snapshot);
    const reviewer = leave.reviewedBy ? byId.get(leave.reviewedBy) : null;
    return {
      ...leave,
      employee: byId.get(leave.employee) || null,
      reviewedBy: reviewer ? { _id: reviewer._id, id: reviewer.id, name: reviewer.name } : null,
    };
  });
}
