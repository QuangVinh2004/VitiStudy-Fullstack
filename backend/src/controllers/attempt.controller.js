import attemptService from "../services/attempt.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePositiveInt } from "../utils/helpers.js";
import { success } from "../utils/response.js";

export const startAttempt = asyncHandler(async (req, res) => {
  const result = await attemptService.startAttempt(
    req.user.id,
    req.body.exam_id
  );
  return success(res, result, "Attempt started successfully");
});

export const saveMultipleAnswers = asyncHandler(async (req, res) => {
  const attemptId = parsePositiveInt(req.params.attemptId, "attempt ID");
  const result = await attemptService.saveMultipleAnswers(
    attemptId,
    req.body.answers
  );
  return success(res, result, "Answers saved successfully");
});

export const submitAttempt = asyncHandler(async (req, res) => {
  const attemptId = parsePositiveInt(req.params.attemptId, "attempt ID");
  const result = await attemptService.submitExam(attemptId, req.user.id);
  return success(res, result, "Exam submitted successfully");
});

export const getAttemptResult = asyncHandler(async (req, res) => {
  const attemptId = parsePositiveInt(req.params.attemptId, "attempt ID");
  const result = await attemptService.getAttemptResult(attemptId, req.user.id);
  return success(res, result, "Attempt result retrieved successfully");
});

export const getUserAttempts = asyncHandler(async (req, res) => {
  const examId = req.query.exam_id
    ? parsePositiveInt(req.query.exam_id, "exam ID")
    : null;
  const result = await attemptService.getUserAttempts(req.user.id, examId);
  return success(res, result, "User attempts retrieved successfully");
});

