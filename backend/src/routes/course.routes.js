import express from "express";
import {
  createCourse,
  createCourseWithAI,
  deleteCourse,
  enrollCourse,
  getCourseById,
  getCourses,
  getCoursesByTeacher,
  getEnrolledCourses,
  getStudentsInCourse,
  getTeacherCoursesWithStudents,
  updateCourse,
  updateCourseMetadata,
} from "../controllers/course.controller.js";
import { authenticate, authorizeRoles } from "../middlewares/auth.middleware.js";
import { uploadImage } from "../middlewares/upload.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createCourseAIValidation,
  createCourseValidation,
} from "../validators/course.validator.js";

const router = express.Router();

// Static & nested routes must stay above "/:id"
router.get("/enrolled/my-courses", authenticate, getEnrolledCourses);
router.get(
  "/teacher/:teacherId/courses-with-students",
  getTeacherCoursesWithStudents
);
router.get("/teacher/:teacherId", getCoursesByTeacher);

router.post("/create", uploadImage.single("thumbnail"), createCourseValidation, validate, createCourse);
router.post("/create-ai", createCourseAIValidation, validate, createCourseWithAI);

router.get("/", getCourses);
router.get("/:id", getCourseById);
router.post("/:id/enroll", authenticate, enrollCourse);
router.get(
  "/:id/students",
  authenticate,
  authorizeRoles("teacher"),
  getStudentsInCourse
);
router.put("/:id/metadata", uploadImage.single("thumbnail"), updateCourseMetadata);
router.put("/:id", updateCourse);
router.delete("/:id", deleteCourse);

export default router;

