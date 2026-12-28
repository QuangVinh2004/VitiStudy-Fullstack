import express from "express";
import {
  getAttemptResult,
  getUserAttempts,
  saveMultipleAnswers,
  startAttempt,
  submitAttempt,
} from "../controllers/attempt.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  saveAnswersValidation,
  startAttemptValidation,
} from "../validators/attempt.validator.js";

const router = express.Router();

router.use(authenticate);

router.post("/start", startAttemptValidation, validate, startAttempt);
router.post(
  "/:attemptId/answers",
  saveAnswersValidation,
  validate,
  saveMultipleAnswers
);
router.post("/:attemptId/submit", submitAttempt);
router.get("/:attemptId/result", getAttemptResult);
router.get("/", getUserAttempts);

export default router;

