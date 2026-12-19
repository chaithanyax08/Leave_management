import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { config } from "./config.js";

const app = getApps().length
  ? getApp()
  : initializeApp({
      credential: cert({
        projectId: config.FIREBASE_PROJECT_ID,
        clientEmail: config.FIREBASE_CLIENT_EMAIL,
        privateKey: config.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      }),
      projectId: config.FIREBASE_PROJECT_ID,
    });

export const db = getFirestore(app);

function serializeValue(value) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serializeValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serializeValue(item)]));
  }
  return value;
}

export function serializeDocument(snapshot) {
  return { ...serializeValue(snapshot.data()), _id: snapshot.id, id: snapshot.id };
}

export function publicUser(user, id = user.id || user._id) {
  return {
    _id: id,
    id,
    name: user.name,
    email: user.email,
    department: user.department,
    title: user.title || "",
    role: user.role,
    active: user.active,
    ...(user.createdAt ? { createdAt: serializeValue(user.createdAt) } : {}),
    ...(user.updatedAt ? { updatedAt: serializeValue(user.updatedAt) } : {}),
  };
}

export function balanceSummary(balance) {
  return Object.fromEntries(
    ["annual", "sick", "personal"].map((type) => {
      const used = balance[`used${type[0].toUpperCase()}${type.slice(1)}`] || 0;
      return [type, { total: balance[type], used, remaining: balance[type] - used }];
    }),
  );
}
