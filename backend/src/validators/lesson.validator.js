import { body } from "express-validator";

export const createLessonValidation = [
  body("title").notEmpty().withMessage("Title is required"),
];

export const uploadLessonContentValidation = [
  body("type")
    .isIn(["video", "document"])
    .withMessage("Invalid content type"),
];

