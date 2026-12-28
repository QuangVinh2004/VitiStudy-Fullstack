import pool, { withTransaction } from "../config/db.js";
import AppError from "../utils/appError.js";
import { assertTeacherExists, groupBy } from "../utils/helpers.js";

const validateQuestionOptions = (question) => {
  const { question_type, question_text, options } = question;
  const requiresOptions =
    question_type === "MULTIPLE_CHOICE" || question_type === "TRUE_FALSE";

  if (requiresOptions && (!Array.isArray(options) || options.length === 0)) {
    throw new AppError(
      `Question "${question_text}" requires options for type ${question_type}`,
      400
    );
  }

  if (
    question_type === "MULTIPLE_CHOICE" &&
    !options.some((opt) => opt.is_correct === true)
  ) {
    throw new AppError(
      `Question "${question_text}" (MULTIPLE_CHOICE) must have at least one option with is_correct=true`,
      400
    );
  }
};

const createExam = async (payload) => {
  return withTransaction(async (client) => {
    const examRes = await client.query(
      `INSERT INTO exams
        (teacher_id, title, subject, description, duration_minutes, is_active, course_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, teacher_id, title, subject, description, duration_minutes, is_active, course_id, created_at, updated_at`,
      [
        payload.teacher_id,
        payload.title,
        payload.subject || null,
        payload.description || null,
        payload.duration_minutes || null,
        Boolean(payload.is_active),
        payload.course_id || null,
      ]
    );
    const exam = examRes.rows[0];
    exam.sections = [];

    for (const [sectionIdx, section] of payload.sections.entries()) {
      const sectionRes = await client.query(
        `INSERT INTO exam_sections (exam_id, title, description, order_index)
         VALUES ($1, $2, $3, $4)
         RETURNING id, title, description, order_index`,
        [
          exam.id,
          section.title,
          section.description || null,
          section.order_index ?? sectionIdx,
        ]
      );
      const createdSection = sectionRes.rows[0];
      createdSection.questions = [];

      for (const [questionIdx, question] of section.questions.entries()) {
        validateQuestionOptions(question);

        const qRes = await client.query(
          `INSERT INTO questions
            (section_id, question_text, question_type, image_url, points, explanation, correct_text_answer, order_index)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING id, section_id, question_text, question_type, image_url, points, explanation, correct_text_answer, order_index`,
          [
            createdSection.id,
            question.question_text,
            question.question_type,
            question.image_url || null,
            question.points ?? 1.0,
            question.explanation || null,
            question.correct_text_answer || null,
            question.order_index ?? questionIdx,
          ]
        );
        const createdQuestion = qRes.rows[0];
        createdQuestion.options = [];

        if (Array.isArray(question.options)) {
          for (const [optionIdx, opt] of question.options.entries()) {
            const optRes = await client.query(
              `INSERT INTO question_options (question_id, option_text, is_correct, order_index)
               VALUES ($1, $2, $3, $4)
               RETURNING id, question_id, option_text, is_correct, order_index`,
              [
                createdQuestion.id,
                opt.option_text,
                opt.is_correct === true,
                opt.order_index ?? optionIdx,
              ]
            );
            createdQuestion.options.push(optRes.rows[0]);
          }
        }

        createdSection.questions.push(createdQuestion);
      }

      exam.sections.push(createdSection);
    }

    return exam;
  });
};

const getExamById = async (examId) => {
  const examRes = await pool.query(
    `SELECT id, teacher_id, title, subject, description, duration_minutes, is_active, created_at, updated_at
     FROM exams
     WHERE id = $1`,
    [examId]
  );
  if (examRes.rowCount === 0) return null;

  const exam = examRes.rows[0];

  const sectionsRes = await pool.query(
    `SELECT id, exam_id, title, description, order_index
     FROM exam_sections
     WHERE exam_id = $1
     ORDER BY order_index ASC`,
    [examId]
  );
  const sections = sectionsRes.rows;

  if (sections.length === 0) {
    exam.sections = [];
    return exam;
  }

  const sectionIds = sections.map((section) => section.id);
  const questionsRes = await pool.query(
    `SELECT id, section_id, question_text, question_type, image_url, points, explanation, correct_text_answer, order_index
     FROM questions
     WHERE section_id = ANY($1::int[])
     ORDER BY order_index ASC`,
    [sectionIds]
  );
  const questions = questionsRes.rows;

  let optionsByQuestion = new Map();
  if (questions.length > 0) {
    const questionIds = questions.map((question) => question.id);
    const optionsRes = await pool.query(
      `SELECT id, question_id, option_text, is_correct, order_index
       FROM question_options
       WHERE question_id = ANY($1::int[])
       ORDER BY order_index ASC`,
      [questionIds]
    );
    optionsByQuestion = groupBy(optionsRes.rows, (opt) => opt.question_id);
  }

  const questionsBySection = groupBy(
    questions.map((question) => ({
      ...question,
      options: optionsByQuestion.get(question.id) || [],
    })),
    (question) => question.section_id
  );

  exam.sections = sections.map((section) => ({
    ...section,
    questions: questionsBySection.get(section.id) || [],
  }));

  return exam;
};

const getAllExams = async () => {
  const result = await pool.query(
    `SELECT id, teacher_id, title, subject, description,
            duration_minutes, is_active, created_at, updated_at
     FROM exams
     ORDER BY created_at DESC`
  );
  return result.rows;
};

const getExamsByCourseId = async (courseId) => {
  const result = await pool.query(
    `SELECT id, teacher_id, title, subject, description,
            duration_minutes, is_active, course_id, created_at, updated_at
     FROM exams
     WHERE course_id = $1
     ORDER BY created_at DESC`,
    [courseId]
  );
  return result.rows;
};

const getExamAttemptsByTeacher = async (examId, teacherId) => {
  const examRes = await pool.query(
    `SELECT id, title, teacher_id, subject, description, duration_minutes, course_id
     FROM exams
     WHERE id = $1`,
    [examId]
  );
  if (examRes.rowCount === 0) {
    throw new AppError("Bài kiểm tra không tồn tại", 404);
  }

  const exam = examRes.rows[0];
  if (exam.teacher_id !== teacherId) {
    throw new AppError("Bạn không có quyền truy cập bài kiểm tra này", 403);
  }

  const attemptsRes = await pool.query(
    `SELECT
       ea.id AS attempt_id,
       ea.user_id AS student_id,
       u.username AS student_name,
       u.email AS student_email,
       u.avatar AS student_avatar,
       ea.started_at,
       ea.completed_at,
       ea.total_score,
       ea.ai_feedback_summary
     FROM exam_attempts ea
     INNER JOIN users u ON ea.user_id = u.id
     WHERE ea.exam_id = $1
     ORDER BY ea.completed_at DESC NULLS LAST, ea.started_at DESC`,
    [examId]
  );

  const completedAttempts = attemptsRes.rows.filter(
    (attempt) => attempt.completed_at !== null
  ).length;

  return {
    exam,
    attempts: attemptsRes.rows,
    total_attempts: attemptsRes.rows.length,
    completed_attempts: completedAttempts,
    in_progress_attempts: attemptsRes.rows.length - completedAttempts,
  };
};

const getTeacherCoursesWithExams = async (teacherId) => {
  const teacher = await assertTeacherExists(pool, teacherId);

  const coursesRes = await pool.query(
    `SELECT id AS course_id, title AS course_title
     FROM courses
     WHERE teacher_id = $1
     ORDER BY created_at DESC`,
    [teacherId]
  );
  const courses = coursesRes.rows;

  if (courses.length > 0) {
    const courseIds = courses.map((course) => course.course_id);
    const examsRes = await pool.query(
      `SELECT
         e.course_id,
         e.id AS exam_id,
         e.title AS exam_title,
         e.subject,
         e.description,
         e.duration_minutes,
         e.is_active,
         e.created_at,
         e.updated_at,
         COUNT(DISTINCT ea.id) AS total_attempts
       FROM exams e
       LEFT JOIN exam_attempts ea ON e.id = ea.exam_id
       WHERE e.course_id = ANY($1::int[])
       GROUP BY e.id
       ORDER BY e.created_at DESC`,
      [courseIds]
    );
    const examsByCourse = groupBy(examsRes.rows, (row) => row.course_id);

    for (const course of courses) {
      course.exams = (examsByCourse.get(course.course_id) || []).map(
        ({ course_id, ...exam }) => exam
      );
    }
  }

  return {
    teacher: {
      id: teacher.id,
      username: teacher.username,
    },
    courses,
    total_courses: courses.length,
  };
};

export default {
  createExam,
  getExamById,
  getAllExams,
  getExamsByCourseId,
  getExamAttemptsByTeacher,
  getTeacherCoursesWithExams,
};

