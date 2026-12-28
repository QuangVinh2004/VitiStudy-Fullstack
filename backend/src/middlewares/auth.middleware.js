import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { error } from "../utils/response.js";

export const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return error(res, "No token provided", 401);
  }

  try {
    req.user = jwt.verify(token, env.jwtSecret);
    next();
  } catch {
    return error(res, "Invalid token", 403);
  }
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user?.role)) {
      return error(res, "Không có quyền truy cập", 403);
    }
    next();
  };
};

