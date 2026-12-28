import pool, { withTransaction } from "../config/db.js";
import AppError from "../utils/appError.js";
import { checkShortAnswer } from "./ai.service.js";

const gradeShortAnswerWithFallback = async (question, textAnswer) => {
  if (!textAnswer || !question.correct_text_answer) {
    return { isCorrect: false, scoreObtained: 0, aiFeedbackDetail: null };
  }

  try {
    const aiResult = await checkShortAnswer({
      question: question.question_text,
      userAnswer: textAnswer,
      correctAnswer: question.correct_text_answer,
    });

    const isCorrect = Boolean(aiResult.isCorrect);
    return {
      isCorrect,
      scoreObtained: isCorrect ? question.points : 0,
      aiFeedbackDetail: JSON.stringify({
        accuracy: aiResult.accuracy,
        feedback: aiResult.feedback,
      }),
    };
  } catch (err) {
    console.error("AI grading error, falling back to exact match:", err.message);
    const isCorrect =
      textAnswer.trim().toLowerCase() ===
      question.correct_text_answer.trim().toLowerCase();
    return {
      isCorrect,
      scoreObtained: isCorrect ? question.points : 0,
      aiFeedbackDetail: null,
    };
  }
};

const startAttempt = async (userId, examId) => {
  const examRes = await pool.query(
    `SELECT id, title, duration_minutes, is_active FROM exams WHERE id = $1`,
    [examId]
  );
  if (examRes.rowCount === 0) {
    throw new AppError("Exam not found", 404);
  }

  const attemptRes = await pool.query(
    `INSERT INTO exam_attempts (user_id, exam_id, started_at)
     VALUES ($1, $2, CURRENT_TIMESTAMP)
     RETURNING id, user_id, exam_id, started_at, completed_at, total_score`,
    [userId, examId]
  );

  return {
    attempt: attemptRes.rows[0],
    exam: examRes.rows[0],
  };
};

const saveMultipleAnswers = async (attemptId, answers) => {
  return withTransaction(async (client) => {
    const attemptRes = await client.query(
      `SELECT id, completed_at FROM exam_attempts WHERE id = $1`,
      [attemptId]
    );
    if (attemptRes.rowCount === 0) {
      throw new AppError("Attempt not found", 404);
    }
    if (attemptRes.rows[0].completed_at) {
      throw new AppError("Cannot modify a completed attempt", 400);
    }

    const savedAnswers = [];
    for (const { question_id, selected_option_id, text_answer } of answers) {
      const result = await client.query(
        `INSERT INTO student_answers (attempt_id, question_id, selected_option_id, text_answer)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (attempt_id, question_id)
         DO UPDATE SET
           selected_option_id = EXCLUDED.selected_option_id,
           text_answer = EXCLUDED.text_answer
         RETURNING id, attempt_id, question_id, selected_option_id, text_answer`,
        [
          attemptId,
          question_id,
          selected_option_id || null,
          text_answer || null,
        ]
      );
      savedAnswers.push(result.rows[0]);
    }

    return savedAnswers;
  });
};

const submitExam = async (attemptId, userId) => {
  return withTransaction(async (client) => {
    const attemptRes = await client.query(
      `SELECT id, user_id, exam_id, completed_at FROM exam_attempts WHERE id = $1`,
      [attemptId]
    );
    if (attemptRes.rowCount === 0) {
      throw new AppError("Attempt not found", 404);
    }

    const attempt = attemptRes.rows[0];
    if (attempt.user_id !== userId) {
      throw new AppError("Unauthorized: This attempt does not belong to you", 403);
    }
    if (attempt.completed_at) {
      throw new AppError("Attempt already submitted", 400);
    }

    const questionsRes = await client.query(
      `SELECT q.id, q.question_type, q.points, q.correct_text_answer, q.question_text
       FROM questions q
       JOIN exam_sections es ON q.section_id = es.id
       WHERE es.exam_id = $1
       ORDER BY q.order_index`,
      [attempt.exam_id]
    );
    const existingAnswersRes = await client.query(
      `SELECT id, question_id, selected_option_id, text_answer
       FROM student_answers
       WHERE attempt_id = $1`,
      [attemptId]
    );

    const answerByQuestionId = new Map(
      existingAnswersRes.rows.map((row) => [row.question_id, row])
    );

    const allQuestions = questionsRes.rows;
    let totalScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    for (const question of allQuestions) {
      const studentAnswer = answerByQuestionId.get(question.id);

      if (!studentAnswer) {
        await client.query(
          `INSERT INTO student_answers (attempt_id, question_id, is_correct, score_obtained)
           VALUES ($1, $2, FALSE, 0)`,
          [attemptId, question.id]
        );
        unansweredCount++;
        continue;
      }

      let isCorrect = false;
      let scoreObtained = 0;
      let aiFeedbackDetail = null;

      if (
        question.question_type === "MULTIPLE_CHOICE" ||
        question.question_type === "TRUE_FALSE"
      ) {
        if (studentAnswer.selected_option_id) {
          const optionRes = await client.query(
            `SELECT is_correct FROM question_options WHERE id = $1`,
            [studentAnswer.selected_option_id]
          );
          if (optionRes.rows[0]?.is_correct) {
            isCorrect = true;
            scoreObtained = question.points;
          }
        }
      } else if (question.question_type === "SHORT_ANSWER") {
        ({ isCorrect, scoreObtained, aiFeedbackDetail } =
          await gradeShortAnswerWithFallback(
            question,
            studentAnswer.text_answer
          ));
      }

      await client.query(
        `UPDATE student_answers
         SET is_correct = $1, score_obtained = $2, ai_feedback_detail = COALESCE($3, ai_feedback_detail)
         WHERE id = $4`,
        [isCorrect, scoreObtained, aiFeedbackDetail, studentAnswer.id]
      );

      totalScore += scoreObtained;
      if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }
    }

    const updatedAttemptRes = await client.query(
      `UPDATE exam_attempts
       SET completed_at = CURRENT_TIMESTAMP, total_score = $1
       WHERE id = $2
       RETURNING id, user_id, exam_id, started_at, completed_at, total_score`,
      [totalScore, attemptId]
    );

    return {
      attempt: updatedAttemptRes.rows[0],
      total_questions: allQuestions.length,
      correct_answers: correctCount,
      wrong_answers: wrongCount,
      unanswered: unansweredCount,
      total_score: totalScore,
    };
  });
};

const getAttemptResult = async (attemptId, userId) => {
  const attemptRes = await pool.query(
    `SELECT ea.id, ea.user_id, ea.exam_id, ea.started_at, ea.completed_at, ea.total_score,
            e.title AS exam_title, e.duration_minutes
     FROM exam_attempts ea
     JOIN exams e ON ea.exam_id = e.id
     WHERE ea.id = $1`,
    [attemptId]
  );
  if (attemptRes.rowCount === 0) {
    throw new AppError("Attempt not found", 404);
  }

  const attempt = attemptRes.rows[0];
  if (attempt.user_id !== userId) {
    throw new AppError("Unauthorized: Cannot view this attempt", 403);
  }

  const answersRes = await pool.query(
    `SELECT
       sa.id AS answer_id,
       sa.question_id,
       sa.selected_option_id,
       sa.text_answer,
       sa.is_correct,
       sa.score_obtained,
       sa.ai_feedback_detail,
       q.question_text,
       q.question_type,
       q.points,
       q.image_url,
       q.explanation,
       qo.option_text AS selected_option_text,
       (
         SELECT json_agg(
           json_build_object(
             'id', qo2.id,
             'option_text', qo2.option_text,
             'is_correct', qo2.is_correct
           ) ORDER BY qo2.order_index
         )
         FROM question_options qo2
         WHERE qo2.question_id = q.id
       ) AS all_options
     FROM student_answers sa
     JOIN questions q ON sa.question_id = q.id
     LEFT JOIN question_options qo ON sa.selected_option_id = qo.id
     WHERE sa.attempt_id = $1
     ORDER BY q.order_index`,
    [attemptId]
  );

  return {
    attempt: {
      id: attempt.id,
      exam_id: attempt.exam_id,
      exam_title: attempt.exam_title,
      started_at: attempt.started_at,
      completed_at: attempt.completed_at,
      total_score: attempt.total_score,
      duration_minutes: attempt.duration_minutes,
    },
    answers: answersRes.rows,
  };
};

const getUserAttempts = async (userId, examId = null) => {
  const params = [userId];
  let examFilter = "";

  if (examId) {
    params.push(examId);
    examFilter = " AND ea.exam_id = $2";
  }

  const result = await pool.query(
    `SELECT ea.id, ea.exam_id, ea.started_at, ea.completed_at, ea.total_score,
            e.title AS exam_title, e.duration_minutes
     FROM exam_attempts ea
     JOIN exams e ON ea.exam_id = e.id
     WHERE ea.user_id = $1${examFilter}
     ORDER BY ea.started_at DESC`,
    params
  );
  return result.rows;
};

export default {
  startAttempt,
  saveMultipleAnswers,
  submitExam,
  getAttemptResult,
  getUserAttempts,
};
