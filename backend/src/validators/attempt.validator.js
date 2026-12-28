import { body } from "express-validator";

export const startAttemptValidation = [
  body("exam_id")
    .isInt({ min: 1 })
    .withMessage("exam_id must be a positive integer"),
];

export const saveAnswersValidation = [
  body("answers")
    .isArray({ min: 1 })
    .withMessage("answers must be a non-empty array"),
  body("answers.*.question_id")
    .isInt({ min: 1 })
    .withMessage("Each answer must have a valid question_id"),
];

