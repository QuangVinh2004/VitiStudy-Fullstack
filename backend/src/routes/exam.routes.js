import express from "express";
import {
  createExam,
  generateAIExam,
  getAllExams,
  getExam,
  getExamAttempts,
  getExamsByCourseId,
  getTeacherCoursesWithExams,
} from "../controllers/exam.controller.js";
import { authenticate, authorizeRoles } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createExamValidation,
  generateAIExamValidation,
} from "../validators/exam.validator.js";

const router = express.Router();

router.post(
  "/create",
  authenticate,
  authorizeRoles("admin", "teacher"),
  createExamValidation,
  validate,
  createExam
);
router.post(
  "/generate-ai",
  authenticate,
  authorizeRoles("admin", "teacher"),
  generateAIExamValidation,
  validate,
  generateAIExam
);

router.get("/", authenticate, getAllExams);
router.get("/teacher/:teacherId/courses-with-exams", getTeacherCoursesWithExams);
router.get("/course/:course_id", authenticate, getExamsByCourseId);
router.get(
  "/:id/attempts",
  authenticate,
  authorizeRoles("admin", "teacher"),
  getExamAttempts
);
router.get("/:id", authenticate, getExam);

export default router;

