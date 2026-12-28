import express from "express";
import {
  createSection,
  deleteSection,
  getSectionsByCourse,
} from "../controllers/section.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createSectionValidation } from "../validators/section.validator.js";

const router = express.Router();

router.get("/:courseId", getSectionsByCourse);
router.post("/:courseId", createSectionValidation, validate, createSection);
router.delete("/:sectionId", deleteSection);

export default router;

