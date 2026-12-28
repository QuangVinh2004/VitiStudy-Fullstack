import { body } from "express-validator";

export const registerValidation = [
  body("username").notEmpty().withMessage("Username is required"),
  body("email").isEmail().withMessage("Invalid email format"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("role").notEmpty().withMessage("Role is required"),
];

export const loginValidation = [
  body("email").isEmail().withMessage("Invalid email format"),
  body("password").notEmpty().withMessage("Password is required"),
];

export const updateUserValidation = [
  body("username").optional().notEmpty().withMessage("Username cannot be empty"),
  body("email").optional().isEmail().withMessage("Invalid email format"),
];

