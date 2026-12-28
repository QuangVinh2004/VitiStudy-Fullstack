import geminiClient from "../config/gemini.js";
import { env } from "../config/env.js";
import AppError from "../utils/appError.js";
import { parseJsonFromAI } from "../utils/helpers.js";

/**
 * Send a prompt to Gemini and parse the JSON response.
 */
const generateJson = async (prompt) => {
  const response = await geminiClient.models.generateContent({
    model: env.geminiModel,
    contents: prompt,
  });

  return parseJsonFromAI(response.text);
};

export const generateCourseOutline = async ({
  subject,
  topic,
  level = "Beginner",
  numSections = 4,
  lessonsPerSection = 3,
}) => {
  const totalLessons = numSections * lessonsPerSection;
  const prompt = `
Bạn là một hệ thống tạo nội dung khóa học E-LEARNING.

Thông tin đầu vào:
- Môn học: ${subject}
- Chủ đề: ${topic}
- Trình độ: ${level}
- Số section: ${numSections}
- Số bài học mỗi section: ${lessonsPerSection}
- Ngôn ngữ: Tiếng Việt

YÊU CẦU BẮT BUỘC:
1. Section.title CHỈ là tên nội dung
   ❌ KHÔNG chứa "Section", "Chương", số thứ tự
   ✅ Ví dụ đúng: "Bối cảnh lịch sử và Sự chuẩn bị"

2. Lesson.title cũng KHÔNG đánh số
   ❌ Sai: "Bài 1: Khái niệm"
   ✅ Đúng: "Khái niệm cơ bản"

3. Mỗi section có đúng ${lessonsPerSection} lesson
4. Tổng số lesson = ${totalLessons}
5. Lesson.type chỉ có: "video" hoặc "document"
6. Không tạo link thật → để chuỗi rỗng ""
7. CHỈ trả về JSON thuần, KHÔNG markdown, KHÔNG giải thích

FORMAT JSON CHÍNH XÁC:
{
  "title": "Tên khóa học",
  "description": "Mô tả ngắn gọn khóa học",
  "price": 0,
  "duration": "8 tuần",
  "level": "${level}",
  "total_lessons": ${totalLessons},
  "thumbnail": "",
  "sections": [
    {
      "title": "Tên section",
      "lessons": [
        {
          "title": "Tên bài học",
          "type": "video",
          "duration": "10 phút",
          "video_url": "",
          "document_url": ""
        }
      ]
    }
  ]
}
`;

  try {
    return await generateJson(prompt);
  } catch (err) {
    throw new AppError(`Failed to generate course: ${err.message}`, 502);
  }
};

export const generateExamWithAI = async ({
  title,
  subject,
  topic,
  difficulty = "medium",
  numQuestions = 10,
}) => {
  const prompt = `
Hãy tạo một đề kiểm tra với các thông tin sau:
- Tên bài kiểm tra: ${title}
- Môn học: ${subject}
- Chủ đề: ${topic}
- Độ khó: ${difficulty}
- Số câu hỏi: ${numQuestions}
- Ngôn ngữ: Việt Nam

Yêu cầu:
1. Tạo ${numQuestions} câu hỏi với các dạng: trắc nghiệm (MULTIPLE_CHOICE), đúng/sai (TRUE_FALSE), và tự luận ngắn (SHORT_ANSWER)
2. Mỗi câu trắc nghiệm phải có 4 lựa chọn, trong đó có đúng 1 đáp án đúng
3. Câu đúng/sai chỉ có 2 lựa chọn: Đúng và Sai
4. Câu tự luận ngắn cần có đáp án mẫu
5. Phân phối điểm hợp lý (tổng 10 điểm)

Trả về kết quả theo định dạng JSON sau (chỉ trả về JSON, không có text khác):
{
  "title": "Tên đề kiểm tra",
  "description": "Mô tả ngắn về đề kiểm tra (Topic)",
  "subject": "Môn học",
  "sections": [
    {
      "title": "Phần 1: Trắc nghiệm",
      "questions": [
        {
          "question_text": "Nội dung câu hỏi",
          "question_type": "MULTIPLE_CHOICE",
          "points": 1,
          "options": [
            { "option_text": "Lựa chọn A", "is_correct": false },
            { "option_text": "Lựa chọn B", "is_correct": true }
          ]
        }
      ]
    },
    {
      "title": "Phần 2: Đúng/Sai",
      "questions": [
        {
          "question_text": "Câu hỏi đúng/sai",
          "question_type": "TRUE_FALSE",
          "points": 0.5,
          "options": [
            { "option_text": "Đúng", "is_correct": true },
            { "option_text": "Sai", "is_correct": false }
          ]
        }
      ]
    },
    {
      "title": "Phần 3: Tự luận",
      "questions": [
        {
          "question_text": "Câu hỏi tự luận",
          "question_type": "SHORT_ANSWER",
          "points": 1.5,
          "correct_text_answer": "Đáp án mẫu"
        }
      ]
    }
  ]
}
`;

  try {
    return await generateJson(prompt);
  } catch (err) {
    throw new AppError(`Failed to generate exam: ${err.message}`, 502);
  }
};

export const checkShortAnswer = async ({
  question,
  userAnswer,
  correctAnswer,
}) => {
  const prompt = `
Bạn là một giáo viên chấm bài. Hãy đánh giá câu trả lời của học sinh theo tiêu chí sau:

CÂU HỎI:
${question}

ĐÁP ÁN CHUẨN (từ cơ sở dữ liệu):
${correctAnswer}

CÂU TRẢ LỜI CỦA HỌC SINH:
${userAnswer}

TIÊU CHÍ ĐÁNH GIÁ:
- Câu trả lời của học sinh cần đạt ít nhất 70% độ chính xác so với đáp án chuẩn
- Không cần trùng khớp hoàn toàn về từ ngữ, nhưng phải đúng về ý nghĩa và nội dung chính
- Chấp nhận các cách diễn đạt khác nhau nếu ý nghĩa tương đương
- Bỏ qua lỗi chính tả nhỏ, sai dấu câu không ảnh hưởng đến ý nghĩa
- Nếu đáp án là số hoặc công thức, cần chính xác hơn

YÊU CẦU:
Trả về kết quả theo định dạng JSON sau (chỉ trả về JSON, không có text khác):
{
  "isCorrect": true/false,
  "accuracy": <số từ 0-100, ví dụ: 75>,
  "feedback": "Nhận xét ngắn gọn về câu trả lời (1-2 câu)"
}

Lưu ý:
- "isCorrect" là true nếu accuracy >= 70, false nếu < 70
- "feedback" nên khích lệ nếu đúng, hoặc gợi ý cải thiện nếu chưa đúng
`;

  try {
    const result = await generateJson(prompt);
    return {
      isCorrect: Boolean(result.isCorrect),
      accuracy: result.accuracy,
      feedback: result.feedback,
    };
  } catch (err) {
    throw new AppError(`Failed to check answer: ${err.message}`, 502);
  }
};

export default {
  generateCourseOutline,
  generateExamWithAI,
  checkShortAnswer,
};

