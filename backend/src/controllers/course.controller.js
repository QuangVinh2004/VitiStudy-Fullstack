import courseService from "../services/course.service.js";
import AppError from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePositiveInt } from "../utils/helpers.js";
import { success } from "../utils/response.js";
import { uploadToCloudinary } from "../utils/upload.js";

export const enrollCourse = asyncHandler(async (req, res) => {
  const enrollment = await courseService.enrollCourse({
    student_id: req.user.id,
    course_id: req.params.id,
  });
  return success(res, enrollment, "Enroll course successfully");
});

export const getEnrolledCourses = asyncHandler(async (req, res) => {
  const courses = await courseService.getEnrolledCourses(req.user.id);
  return success(res, courses, "Fetched enrolled courses successfully");
});

export const getStudentsInCourse = asyncHandler(async (req, res) => {
  const result = await courseService.getStudentsInCourse(
    req.params.id,
    req.user.id
  );
  return success(res, result, "Fetched students in course successfully");
});

export const getTeacherCoursesWithStudents = asyncHandler(async (req, res) => {
  const teacherId = parsePositiveInt(req.params.teacherId, "Teacher ID");
  const result = await courseService.getTeacherCoursesWithStudents(teacherId);
  return success(
    res,
    result,
    "Fetched teacher courses with students successfully"
  );
});

export const getCourses = asyncHandler(async (req, res) => {
  const courses = await courseService.getAll();
  return success(res, courses, "Fetched courses successfully");
});

export const getCoursesByTeacher = asyncHandler(async (req, res) => {
  const courses = await courseService.getByTeacherId(req.params.teacherId);
  return success(res, courses, "Fetched courses by teacher successfully");
});

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await courseService.getById(req.params.id);
  if (!course) throw new AppError("Course not found", 404);
  return success(res, course, "Fetched course successfully");
});

export const createCourse = asyncHandler(async (req, res) => {
  const thumbnailUrl = req.file
    ? await uploadToCloudinary(req.file, "thumbnails")
    : null;

  const course = await courseService.createCourse({
    ...req.body,
    thumbnail: thumbnailUrl,
  });
  return success(res, course, "Course created successfully");
});

export const createCourseWithAI = asyncHandler(async (req, res) => {
  const course = await courseService.createCourseWithAI(req.body);
  return success(res, course, "Course created with AI successfully");
});

export const updateCourseMetadata = asyncHandler(async (req, res) => {
  const thumbnailUrl = req.file
    ? await uploadToCloudinary(req.file, "thumbnails")
    : null;

  const updated = await courseService.updateCourseMetadata(req.params.id, {
    price: req.body.price,
    thumbnail: thumbnailUrl,
  });
  if (!updated) throw new AppError("Course not found", 404);
  return success(res, updated, "Course metadata updated successfully");
});

export const updateCourse = asyncHandler(async (req, res) => {
  const updated = await courseService.updateCourse(req.params.id, req.body);
  if (!updated) throw new AppError("Course not found", 404);
  return success(res, updated, "Course updated successfully");
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const deleted = await courseService.deleteCourse(req.params.id);
  if (!deleted) throw new AppError("Course not found", 404);
  return success(res, deleted, "Course deleted successfully");
});

