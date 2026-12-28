import express from "express";
import {
  createLesson,
  deleteLesson,
  uploadLessonContent,
} from "../controllers/lesson.controller.js";
import { uploadLessonMedia } from "../middlewares/upload.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createLessonValidation,
  uploadLessonContentValidation,
} from "../validators/lesson.validator.js";

const router = express.Router();

router.post(
  "/:sectionId",
  uploadLessonMedia.single("file"),
  createLessonValidation,
  validate,
  createLesson
);
router.put(
  "/:lessonId/upload",
  uploadLessonMedia.single("file"),
  uploadLessonContentValidation,
  validate,
  uploadLessonContent
);
router.delete("/:lessonId", deleteLesson);

export default router;

