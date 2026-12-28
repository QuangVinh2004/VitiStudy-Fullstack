import multer from "multer";
import { error } from "../utils/response.js";

export const notFoundHandler = (req, res) => {
  return error(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
};

export const errorHandler = (err, req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return error(res, err.message, 400);
  }

  const statusCode = err.statusCode || 500;
  const message =
    err.isOperational || statusCode < 500
      ? err.message
      : err.message || "Internal Server Error";

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  return error(res, message, statusCode);
};

