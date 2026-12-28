import express from "express";
import {
  getAllUsers,
  getUserById,
  login,
  register,
  updateUser,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  loginValidation,
  registerValidation,
  updateUserValidation,
} from "../validators/auth.validator.js";

const router = express.Router();

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.put(
  "/update",
  authenticate,
  uploadImage.single("avatar"),
  updateUserValidation,
  validate,
  updateUser
);
router.get("/users", authenticate, getAllUsers);
router.get("/users/:id", authenticate, getUserById);

export default router;

