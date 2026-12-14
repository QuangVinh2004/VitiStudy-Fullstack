-- Dữ liệu mẫu (seed) cho dự án VitiStudy (database: dacn2)
-- Mật khẩu mặc định cho tất cả tài khoản mẫu bên dưới là: 123456

BEGIN;

-- 1. Tài khoản mẫu (teacher, student, admin)
INSERT INTO users (id, username, email, password, phone_number, role, avatar)
VALUES
  (1, 'Giáo viên Demo', 'teacher@vitistudy.com', '$2b$10$arlcw2Tv5flJgHHq4WG2NeDXxpYuYMe4Pkabr8ezf/lOiLOJb7ZIC', '0901234567', 'teacher', 'https://cdn.pixabay.com/photo/2023/02/18/11/00/icon-7797704_640.png'),
  (2, 'Học viên Demo', 'student@vitistudy.com', '$2b$10$arlcw2Tv5flJgHHq4WG2NeDXxpYuYMe4Pkabr8ezf/lOiLOJb7ZIC', '0907654321', 'student', 'https://cdn.pixabay.com/photo/2023/02/18/11/00/icon-7797704_640.png'),
  (3, 'Admin Demo', 'admin@vitistudy.com', '$2b$10$arlcw2Tv5flJgHHq4WG2NeDXxpYuYMe4Pkabr8ezf/lOiLOJb7ZIC', '0909999999', 'admin', 'https://cdn.pixabay.com/photo/2023/02/18/11/00/icon-7797704_640.png')
ON CONFLICT (id) DO NOTHING;

-- 2. Khóa học mẫu
INSERT INTO courses (id, title, description, price, duration, level, total_lessons, thumbnail, teacher_id)
VALUES
  (1, 'Lập trình Web Fullstack với React & Node.js', 'Khóa học xây dựng ứng dụng web hoàn chỉnh từ frontend đến backend.', 499000, '8 tuần', 'Beginner', 4, 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800', 1),
  (2, 'Cơ sở dữ liệu PostgreSQL thực chiến', 'Nắm vững thiết kế schema, truy vấn SQL và tối ưu hiệu năng.', 0, '4 tuần', 'Intermediate', 2, 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800', 1)
ON CONFLICT (id) DO NOTHING;

-- 3. Chương (sections) của khóa học
INSERT INTO sections (id, course_id, title)
VALUES
  (1, 1, 'Giới thiệu và cài đặt môi trường'),
  (2, 1, 'Xây dựng REST API với Express'),
  (3, 2, 'Thiết kế bảng và quan hệ')
ON CONFLICT (id) DO NOTHING;

-- 4. Bài học (lessons)
INSERT INTO lessons (id, section_id, title, type, duration, video_url, document_url)
VALUES
  (1, 1, 'Tổng quan về kiến trúc Web', 'video', '12 phút', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', ''),
  (2, 1, 'Cài đặt Node.js và VS Code', 'document', '8 phút', '', 'https://nodejs.org/en/docs'),
  (3, 2, 'Routing và Middleware trong Express', 'video', '18 phút', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', ''),
  (4, 2, 'Kết nối PostgreSQL với pg', 'document', '15 phút', '', 'https://node-postgres.com/'),
  (5, 3, 'Khóa chính và khóa ngoại', 'video', '14 phút', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', ''),
  (6, 3, 'Chuẩn hóa dữ liệu 1NF - 3NF', 'document', '10 phút', '', 'https://www.postgresql.org/docs/')
ON CONFLICT (id) DO NOTHING;

-- 5. Đăng ký khóa học mẫu
INSERT INTO course_enrollments (id, student_id, course_id, status, progress)
VALUES
  (1, 2, 1, 'enrolled', 50),
  (2, 2, 2, 'completed', 100)
ON CONFLICT (id) DO NOTHING;

-- 6. Bài kiểm tra mẫu
INSERT INTO exams (id, teacher_id, course_id, title, subject, description, duration_minutes, is_active)
VALUES
  (1, 1, 1, 'Kiểm tra giữa khóa Web Fullstack', 'Lập trình Web', 'Đề kiểm tra kiến thức nền tảng React và Express.', 30, TRUE)
ON CONFLICT (id) DO NOTHING;

-- 7. Phần thi (exam_sections)
INSERT INTO exam_sections (id, exam_id, title, description, order_index)
VALUES
  (1, 1, 'Phần 1: Trắc nghiệm', 'Chọn một đáp án đúng nhất', 0),
  (2, 1, 'Phần 2: Đúng / Sai', 'Xác định nhận định đúng hoặc sai', 1),
  (3, 1, 'Phần 3: Tự luận ngắn', 'Trả lời ngắn gọn ý chính', 2)
ON CONFLICT (id) DO NOTHING;

-- 8. Câu hỏi (questions)
INSERT INTO questions (id, section_id, question_text, question_type, image_url, points, explanation, correct_text_answer, order_index)
VALUES
  (1, 1, 'Express.js là framework của ngôn ngữ nào?', 'MULTIPLE_CHOICE', NULL, 4.0, 'Express.js là web framework phổ biến của Node.js (JavaScript).', NULL, 0),
  (2, 2, 'PostgreSQL là hệ quản trị cơ sở dữ liệu quan hệ (RDBMS).', 'TRUE_FALSE', NULL, 3.0, 'PostgreSQL là hệ quản trị CSDL quan hệ mã nguồn mở.', NULL, 0),
  (3, 3, 'HTTP method nào thường dùng để tạo mới dữ liệu trong REST API?', 'SHORT_ANSWER', NULL, 3.0, 'POST được dùng để tạo mới tài nguyên trên server.', 'POST', 0)
ON CONFLICT (id) DO NOTHING;

-- 9. Đáp án lựa chọn (question_options)
INSERT INTO question_options (id, question_id, option_text, is_correct, order_index)
VALUES
  (1, 1, 'Python', FALSE, 0),
  (2, 1, 'JavaScript (Node.js)', TRUE, 1),
  (3, 1, 'Java', FALSE, 2),
  (4, 1, 'PHP', FALSE, 3),
  (5, 2, 'Đúng', TRUE, 0),
  (6, 2, 'Sai', FALSE, 1)
ON CONFLICT (id) DO NOTHING;

-- 10. Lần làm bài mẫu (exam_attempts)
INSERT INTO exam_attempts (id, user_id, exam_id, started_at, completed_at, total_score, ai_feedback_summary)
VALUES
  (1, 2, 1, CURRENT_TIMESTAMP - INTERVAL '1 hour', CURRENT_TIMESTAMP - INTERVAL '40 minutes', 10.0, 'Làm bài rất tốt, nắm chắc kiến thức cơ bản.')
ON CONFLICT (id) DO NOTHING;

-- 11. Chi tiết câu trả lời mẫu (student_answers)
INSERT INTO student_answers (id, attempt_id, question_id, selected_option_id, text_answer, is_correct, score_obtained, ai_feedback_detail)
VALUES
  (1, 1, 1, 2, NULL, TRUE, 4.0, NULL),
  (2, 1, 2, 5, NULL, TRUE, 3.0, NULL),
  (3, 1, 3, NULL, 'POST', TRUE, 3.0, 'Chính xác! POST là phương thức chuẩn để tạo mới dữ liệu.')
ON CONFLICT (id) DO NOTHING;

-- Đồng bộ lại giá trị sequence cho các cột id SERIAL để khi thêm dữ liệu mới từ app không bị trùng id
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));
SELECT setval(pg_get_serial_sequence('courses', 'id'), COALESCE((SELECT MAX(id) FROM courses), 1));
SELECT setval(pg_get_serial_sequence('sections', 'id'), COALESCE((SELECT MAX(id) FROM sections), 1));
SELECT setval(pg_get_serial_sequence('lessons', 'id'), COALESCE((SELECT MAX(id) FROM lessons), 1));
SELECT setval(pg_get_serial_sequence('course_enrollments', 'id'), COALESCE((SELECT MAX(id) FROM course_enrollments), 1));
SELECT setval(pg_get_serial_sequence('exams', 'id'), COALESCE((SELECT MAX(id) FROM exams), 1));
SELECT setval(pg_get_serial_sequence('exam_sections', 'id'), COALESCE((SELECT MAX(id) FROM exam_sections), 1));
SELECT setval(pg_get_serial_sequence('questions', 'id'), COALESCE((SELECT MAX(id) FROM questions), 1));
SELECT setval(pg_get_serial_sequence('question_options', 'id'), COALESCE((SELECT MAX(id) FROM question_options), 1));
SELECT setval(pg_get_serial_sequence('exam_attempts', 'id'), COALESCE((SELECT MAX(id) FROM exam_attempts), 1));
SELECT setval(pg_get_serial_sequence('student_answers', 'id'), COALESCE((SELECT MAX(id) FROM student_answers), 1));

COMMIT;

