import { generateExamWithAI } from "../services/ai.service.js";
import examService from "../services/exam.service.js";
import AppError from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePositiveInt } from "../utils/helpers.js";
import { success } from "../utils/response.js";

export const createExam = asyncHandler(async (req, res) => {
  const created = await examService.createExam({
    ...req.body,
    teacher_id: req.user.id,
  });
  return success(res, created, "Exam created successfully");
});

export const generateAIExam = asyncHandler(async (req, res) => {
  const { title, subject, topic, difficulty, numQuestions } = req.body;
  const examData = await generateExamWithAI({
    title,
    subject,
    topic,
    difficulty: difficulty || "medium",
    numQuestions: numQuestions || 10,
  });
  return success(res, examData, "Exam generated successfully");
});

export const getExam = asyncHandler(async (req, res) => {
  const examId = parsePositiveInt(req.params.id, "exam ID");
  const exam = await examService.getExamById(examId);
  if (!exam) throw new AppError("Exam not found", 404);
  return success(res, exam, "Exam retrieved successfully");
});

export const getAllExams = asyncHandler(async (req, res) => {
  const exams = await examService.getAllExams();
  return success(res, exams, "Exams retrieved successfully");
});

export const getExamsByCourseId = asyncHandler(async (req, res) => {
  const courseId = parsePositiveInt(req.params.course_id, "course ID");
  const exams = await examService.getExamsByCourseId(courseId);
  return success(res, exams, "Exams retrieved successfully");
});

export const getExamAttempts = asyncHandler(async (req, res) => {
  const examId = parsePositiveInt(req.params.id, "exam ID");
  const result = await examService.getExamAttemptsByTeacher(
    examId,
    req.user.id
  );
  return success(res, result, "Exam attempts retrieved successfully");
});

export const getTeacherCoursesWithExams = asyncHandler(async (req, res) => {
  const teacherId = parsePositiveInt(req.params.teacherId, "teacher ID");
  const result = await examService.getTeacherCoursesWithExams(teacherId);
  return success(
    res,
    result,
    "Teacher courses with exams retrieved successfully"
  );
});

