import express from "express";
import authRoutes from "./auth.routes.js";
import courseRoutes from "./course.routes.js";
import sectionRoutes from "./section.routes.js";
import lessonRoutes from "./lesson.routes.js";
import examRoutes from "./exam.routes.js";
import attemptRoutes from "./attempt.routes.js";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/courses", courseRoutes);
router.use("/sections", sectionRoutes);
router.use("/lessons", lessonRoutes);
router.use("/exams", examRoutes);
router.use("/attempts", attemptRoutes);

export default router;

