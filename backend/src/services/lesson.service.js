import pool from "../config/db.js";

const CONTENT_COLUMN_MAP = {
  video: "video_url",
  document: "document_url",
};

const createLesson = async (
  sectionId,
  { title, type, duration, video_url, document_url }
) => {
  const result = await pool.query(
    `INSERT INTO lessons
      (section_id, title, type, duration, video_url, document_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [sectionId, title, type, duration, video_url, document_url]
  );
  return result.rows[0];
};

const updateLessonContent = async (lessonId, { type, url }) => {
  const column = CONTENT_COLUMN_MAP[type];
  const result = await pool.query(
    `UPDATE lessons SET ${column} = $1 WHERE id = $2 RETURNING *`,
    [url, lessonId]
  );
  return result.rows[0] || null;
};

const deleteLesson = async (id) => {
  const result = await pool.query(
    `DELETE FROM lessons WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0] || null;
};

export default { createLesson, updateLessonContent, deleteLesson };

