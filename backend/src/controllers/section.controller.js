import sectionService from "../services/section.service.js";
import AppError from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { success } from "../utils/response.js";

export const getSectionsByCourse = asyncHandler(async (req, res) => {
  const data = await sectionService.getByCourseId(req.params.courseId);
  return success(res, data, "Fetched sections and lessons successfully");
});

export const createSection = asyncHandler(async (req, res) => {
  const section = await sectionService.createSection(
    req.params.courseId,
    req.body.title
  );
  return success(res, section, "Section created successfully");
});

export const deleteSection = asyncHandler(async (req, res) => {
  const removed = await sectionService.deleteSection(req.params.sectionId);
  if (!removed) throw new AppError("Section not found", 404);
  return success(res, removed, "Section deleted successfully");
});

