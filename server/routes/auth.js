import { Router } from "express";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config.js";
import { db, publicUser } from "../db.js";
import { createEmployee, createInitialAdmin, findUserByEmail } from "../store.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(72),
  department: z.string().trim().min(2).max(80),
  title: z.string().trim().max(80).optional().default(""),
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});
const adminSetupSchema = z.object({
  setupToken: z.string().min(1).max(512),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(72),
});
const ADMIN_SETUP_ID = "initial-admin";

function setupTokenMatches(candidate) {
  if (!config.ADMIN_SETUP_TOKEN) return false;
  const expected = Buffer.from(config.ADMIN_SETUP_TOKEN);
  const supplied = Buffer.from(candidate);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

function createSession(user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
  return { token, user };
}

authRouter.post("/register", async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase();
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await createEmployee({ ...data, email }, passwordHash);
    return res.status(201).json(createSession(user));
  } catch (error) {
    return next(error);
  }
});

authRouter.get("/admin/setup-status", async (_req, res, next) => {
  try {
    if (!config.ADMIN_SETUP_TOKEN) return res.json({ available: false });
    const [existingAdmin, setupRecord] = await Promise.all([
      db.collection("users").where("role", "==", "admin").limit(1).get(),
      db.collection("adminSetup").doc(ADMIN_SETUP_ID).get(),
    ]);
    return res.json({ available: existingAdmin.empty && !setupRecord.exists });
  } catch (error) {
    return next(error);
  }
});

authRouter.post("/admin/setup", async (req, res, next) => {
  if (!config.ADMIN_SETUP_TOKEN) {
    return res.status(503).json({ message: "Initial administrator setup is not configured." });
  }

  try {
    const data = adminSetupSchema.parse(req.body);
    if (!setupTokenMatches(data.setupToken)) {
      return res.status(401).json({ message: "The setup token is incorrect." });
    }

    const user = await createInitialAdmin(
      { name: data.name, email: data.email.toLowerCase() },
      await bcrypt.hash(data.password, 12),
    );
    return res.status(201).json(createSession(user));
  } catch (error) {
    return next(error);
  }
});

async function login(req, res, next, expectedRole) {
  try {
    const data = loginSchema.parse(req.body);
    const user = await findUserByEmail(data.email.toLowerCase());
    const validPassword = user && await bcrypt.compare(data.password, user.passwordHash);

    if (!user || !validPassword || !user.active || user.role !== expectedRole) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    return res.json(createSession(publicUser(user)));
  } catch (error) {
    return next(error);
  }
}

authRouter.post("/login", (req, res, next) => login(req, res, next, "employee"));
authRouter.post("/admin/login", (req, res, next) => login(req, res, next, "admin"));
authRouter.get("/me", requireAuth, (req, res) => res.json({ user: req.user }));
