import { body } from "express-validator";

export const createSectionValidation = [
  body("title").notEmpty().withMessage("Section title is required"),
];

