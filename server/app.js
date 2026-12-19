import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { authRouter } from "./routes/auth.js";
import { leavesRouter } from "./routes/leaves.js";
import { adminRouter } from "./routes/admin.js";
import { errorHandler, notFound } from "./middleware/errors.js";

export const app = express();

const allowedOrigins = config.CLIENT_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    const error = new Error("This origin is not allowed by the CORS policy.");
    error.statusCode = 403;
    return callback(error);
  },
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }), authRouter);
app.use("/api/leaves", leavesRouter);
app.use("/api/admin", adminRouter);
app.use(notFound);
app.use(errorHandler);
