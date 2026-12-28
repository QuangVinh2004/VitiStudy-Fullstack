import lessonService from "../services/lesson.service.js";
import AppError from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/response.js";
import { uploadToCloudinary } from "../utils/upload.js";

export const createLesson = asyncHandler(async (req, res) => {
  const { title, duration } = req.body;
  let type = null;
  let video_url = null;
  let document_url = null;

  if (req.file) {
    const fileUrl = await uploadToCloudinary(req.file, "lessons");
    if (req.file.mimetype?.startsWith("video/")) {
      type = "video";
      video_url = fileUrl;
    } else {
      type = "document";
      document_url = fileUrl;
    }
  }

  const lesson = await lessonService.createLesson(req.params.sectionId, {
    title,
    type,
    duration,
    video_url,
    document_url,
  });

  return success(res, lesson, "Lesson created successfully");
});

export const uploadLessonContent = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("File is required", 400);
  }

  const fileUrl = await uploadToCloudinary(req.file, "lessons");
  const updatedLesson = await lessonService.updateLessonContent(
    req.params.lessonId,
    { type: req.body.type, url: fileUrl }
  );

  return success(res, updatedLesson, "Lesson content uploaded");
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const deleted = await lessonService.deleteLesson(req.params.lessonId);
  if (!deleted) throw new AppError("Lesson not found", 404);
  return success(res, deleted, "Lesson deleted successfully");
});

