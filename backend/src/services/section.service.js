import pool from "../config/db.js";
import { groupBy } from "../utils/helpers.js";

const getByCourseId = async (courseId) => {
  const [sectionsRes, lessonsRes] = await Promise.all([
    pool.query(
      `SELECT id, title
       FROM sections
       WHERE course_id = $1
       ORDER BY id ASC`,
      [courseId]
    ),
    pool.query(
      `SELECT id, section_id, title, type, duration, video_url, document_url
       FROM lessons
       WHERE section_id IN (SELECT id FROM sections WHERE course_id = $1)
       ORDER BY id ASC`,
      [courseId]
    ),
  ]);

  const lessonsBySection = groupBy(lessonsRes.rows, (lesson) => lesson.section_id);

  return sectionsRes.rows.map((section) => ({
    ...section,
    lessons: lessonsBySection.get(section.id) || [],
  }));
};

const createSection = async (courseId, title) => {
  const result = await pool.query(
    `INSERT INTO sections (course_id, title)
     VALUES ($1, $2)
     RETURNING *`,
    [courseId, title]
  );
  return result.rows[0];
};

const deleteSection = async (sectionId) => {
  const result = await pool.query(
    `DELETE FROM sections WHERE id = $1 RETURNING *`,
    [sectionId]
  );
  return result.rows[0] || null;
};

export default { getByCourseId, createSection, deleteSection };

