import { body } from "express-validator";

export const createCourseValidation = [
  body("title").notEmpty().withMessage("Title is required"),
  body("description").notEmpty().withMessage("Description is required"),
  body("price").isInt({ min: 0 }).withMessage("Price must be a number >= 0"),
  body("level").notEmpty().withMessage("Level is required"),
];

export const createCourseAIValidation = [
  body("teacher_id").notEmpty().withMessage("teacher_id, subject và topic là bắt buộc"),
  body("subject").notEmpty().withMessage("teacher_id, subject và topic là bắt buộc"),
  body("topic").notEmpty().withMessage("teacher_id, subject và topic là bắt buộc"),
];

