import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { publicUser } from "../db.js";
import { findUserById } from "../store.js";

export async function requireAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Sign in to continue." });
  }

  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    const user = await findUserById(payload.sub);
    if (!user || !user.active || user.role !== payload.role) {
      return res.status(401).json({ message: "Your session is no longer valid." });
    }
    req.user = publicUser(user);
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Your session has expired. Please sign in again." });
    }
    return next(error);
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ message: "You don't have permission to access this resource." });
    }
    return next();
  };
}
