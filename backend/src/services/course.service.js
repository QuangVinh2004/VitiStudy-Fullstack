import pool, { withTransaction } from "../config/db.js";
import AppError from "../utils/appError.js";
import {
  assertTeacherExists,
  buildUpdateClauses,
  groupBy,
} from "../utils/helpers.js";
import aiService from "./ai.service.js";

const COURSE_WITH_TEACHER_SELECT = `
  SELECT c.*, u.username AS teacher_name, u.avatar AS teacher_avatar
  FROM courses c
  LEFT JOIN users u ON c.teacher_id = u.id
`;

const ENROLLED_STUDENT_SELECT = `
  SELECT
    ce.course_id,
    u.id AS student_id,
    u.username AS student_name,
    u.email AS student_email,
    u.avatar AS student_avatar,
    u.phone_number,
    ce.enrolled_at,
    ce.status AS enrollment_status,
    ce.progress,
    ce.id AS enrollment_id
  FROM course_enrollments ce
  INNER JOIN users u ON ce.student_id = u.id
`;

const stripSectionPrefix = (title = "") =>
  title
    .replace(/^section\s*\d+[:\-]?\s*/i, "")
    .replace(/^chương\s*\d+[:\-]?\s*/i, "")
    .trim();

const stripLessonPrefix = (title = "") =>
  title.replace(/^bài\s*\d+[:\-]?\s*/i, "").trim();

const getAll = async () => {
  const result = await pool.query(
    `${COURSE_WITH_TEACHER_SELECT} ORDER BY c.id DESC`
  );
  return result.rows;
};

const getById = async (id) => {
  const result = await pool.query(
    `${COURSE_WITH_TEACHER_SELECT} WHERE c.id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const getByTeacherId = async (teacherId) => {
  const result = await pool.query(
    `${COURSE_WITH_TEACHER_SELECT}
     WHERE c.teacher_id = $1
     ORDER BY c.created_at DESC`,
    [teacherId]
  );
  return result.rows;
};

const createCourse = async (data) => {
  const {
    title,
    description,
    price,
    duration,
    level,
    total_lessons,
    thumbnail,
    teacher_id,
  } = data;

  const result = await pool.query(
    `INSERT INTO courses
      (title, description, price, duration, level, total_lessons, thumbnail, teacher_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      price,
      duration,
      level,
      total_lessons,
      thumbnail,
      teacher_id,
    ]
  );
  return result.rows[0];
};

const createCourseWithAI = async ({
  teacher_id,
  subject,
  topic,
  level = "Beginner",
  numSections = 4,
  lessonsPerSection = 3,
}) => {
  const courseData = await aiService.generateCourseOutline({
    subject,
    topic,
    level,
    numSections,
    lessonsPerSection,
  });

  return withTransaction(async (client) => {
    const courseResult = await client.query(
      `INSERT INTO courses
        (title, description, price, duration, level, total_lessons, thumbnail, teacher_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        courseData.title,
        courseData.description,
        courseData.price || 0,
        courseData.duration,
        courseData.level,
        courseData.total_lessons,
        courseData.thumbnail || "",
        teacher_id,
      ]
    );
    const course = courseResult.rows[0];

    for (const section of courseData.sections || []) {
      const sectionResult = await client.query(
        `INSERT INTO sections (course_id, title) VALUES ($1, $2) RETURNING id`,
        [course.id, stripSectionPrefix(section.title)]
      );
      const sectionId = sectionResult.rows[0].id;

      for (const lesson of section.lessons || []) {
        await client.query(
          `INSERT INTO lessons
            (section_id, title, type, duration, video_url, document_url)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            sectionId,
            stripLessonPrefix(lesson.title),
            lesson.type,
            lesson.duration,
            lesson.video_url || "",
            lesson.document_url || "",
          ]
        );
      }
    }

    return course;
  });
};

const updateCourse = async (id, data) => {
  const {
    title,
    description,
    price,
    duration,
    level,
    total_lessons,
    thumbnail,
    teacher_id,
  } = data;

  const result = await pool.query(
    `UPDATE courses
     SET title = $1, description = $2, price = $3, duration = $4, level = $5,
         total_lessons = $6, thumbnail = $7, teacher_id = $8
     WHERE id = $9
     RETURNING *`,
    [
      title,
      description,
      price,
      duration,
      level,
      total_lessons,
      thumbnail,
      teacher_id,
      id,
    ]
  );
  return result.rows[0] || null;
};

const updateCourseMetadata = async (courseId, { price, thumbnail }) => {
  const { clauses, values } = buildUpdateClauses({
    price,
    thumbnail: thumbnail || undefined,
  });

  if (clauses.length === 0) return null;

  values.push(courseId);
  const result = await pool.query(
    `UPDATE courses
     SET ${clauses.join(", ")}
     WHERE id = $${values.length}
     RETURNING *`,
    values
  );
  return result.rows[0] || null;
};

const deleteCourse = async (id) => {
  const result = await pool.query(
    `DELETE FROM courses WHERE id = $1 RETURNING *`,
    [id]
  );
  return result.rows[0] || null;
};

const enrollCourse = async ({ student_id, course_id }) => {
  return withTransaction(async (client) => {
    const userRes = await client.query(
      `SELECT id, role FROM users WHERE id = $1`,
      [student_id]
    );
    if (userRes.rowCount === 0) {
      throw new AppError("User không tồn tại", 404);
    }
    if (userRes.rows[0].role !== "student") {
      throw new AppError("Chỉ học sinh mới được đăng ký khóa học", 403);
    }

    const courseRes = await client.query(
      `SELECT id FROM courses WHERE id = $1`,
      [course_id]
    );
    if (courseRes.rowCount === 0) {
      throw new AppError("Khóa học không tồn tại", 404);
    }

    const enrolledRes = await client.query(
      `SELECT id FROM course_enrollments WHERE student_id = $1 AND course_id = $2`,
      [student_id, course_id]
    );
    if (enrolledRes.rowCount > 0) {
      throw new AppError("Bạn đã đăng ký khóa học này rồi", 409);
    }

    const enrollResult = await client.query(
      `INSERT INTO course_enrollments (student_id, course_id)
       VALUES ($1, $2)
       RETURNING *`,
      [student_id, course_id]
    );
    return enrollResult.rows[0];
  });
};

const getEnrolledCourses = async (studentId) => {
  const result = await pool.query(
    `SELECT
       c.*,
       u.username AS teacher_name,
       u.avatar AS teacher_avatar,
       ce.enrolled_at,
       ce.status AS enrollment_status,
       ce.progress
     FROM course_enrollments ce
     INNER JOIN courses c ON ce.course_id = c.id
     LEFT JOIN users u ON c.teacher_id = u.id
     WHERE ce.student_id = $1
     ORDER BY ce.enrolled_at DESC`,
    [studentId]
  );
  return result.rows;
};

const getStudentsInCourse = async (courseId, teacherId) => {
  const courseCheck = await pool.query(
    `SELECT id, teacher_id FROM courses WHERE id = $1`,
    [courseId]
  );
  if (courseCheck.rowCount === 0) {
    throw new AppError("Khóa học không tồn tại", 404);
  }
  if (courseCheck.rows[0].teacher_id !== teacherId) {
    throw new AppError("Bạn không có quyền truy cập khóa học này", 403);
  }

  const [courseInfo, studentsResult] = await Promise.all([
    pool.query(
      `SELECT
         c.*,
         u.username AS teacher_name,
         u.avatar AS teacher_avatar,
         u.email AS teacher_email,
         COUNT(DISTINCT ce.student_id) AS total_students
       FROM courses c
       LEFT JOIN users u ON c.teacher_id = u.id
       LEFT JOIN course_enrollments ce ON c.id = ce.course_id
       WHERE c.id = $1
       GROUP BY c.id, u.id`,
      [courseId]
    ),
    pool.query(
      `${ENROLLED_STUDENT_SELECT}
       WHERE ce.course_id = $1
       ORDER BY ce.enrolled_at DESC`,
      [courseId]
    ),
  ]);

  return {
    course: courseInfo.rows[0],
    students: studentsResult.rows,
    total_students: studentsResult.rows.length,
  };
};

const getTeacherCoursesWithStudents = async (teacherId) => {
  const teacher = await assertTeacherExists(pool, teacherId);

  const coursesResult = await pool.query(
    `SELECT
       c.*,
       COUNT(DISTINCT ce.student_id) AS total_students
     FROM courses c
     LEFT JOIN course_enrollments ce ON c.id = ce.course_id
     WHERE c.teacher_id = $1
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    [teacherId]
  );

  const courses = coursesResult.rows;

  if (courses.length > 0) {
    const courseIds = courses.map((course) => course.id);
    const studentsResult = await pool.query(
      `${ENROLLED_STUDENT_SELECT}
       WHERE ce.course_id = ANY($1::int[])
       ORDER BY ce.enrolled_at DESC`,
      [courseIds]
    );
    const studentsByCourse = groupBy(
      studentsResult.rows,
      (row) => row.course_id
    );

    for (const course of courses) {
      course.students = (studentsByCourse.get(course.id) || []).map(
        ({ course_id, ...student }) => student
      );
    }
  }

  return {
    teacher,
    courses,
    total_courses: courses.length,
  };
};

export default {
  getAll,
  getById,
  getByTeacherId,
  createCourse,
  createCourseWithAI,
  updateCourse,
  updateCourseMetadata,
  deleteCourse,
  enrollCourse,
  getEnrolledCourses,
  getStudentsInCourse,
  getTeacherCoursesWithStudents,
};

