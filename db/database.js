const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'data.sqlite');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------- SCHEMA ----------
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student', -- student | teacher | admin
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,       -- TSA | HSA | THPT
  teacher_id INTEGER,
  thumbnail TEXT,
  price INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (teacher_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL,
  enrolled_at TEXT DEFAULT (datetime('now')),
  progress INTEGER DEFAULT 0,
  UNIQUE(user_id, course_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER,
  title TEXT NOT NULL,
  category TEXT NOT NULL,       -- TSA | HSA | THPT
  duration_minutes INTEGER DEFAULT 60,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_option TEXT NOT NULL, -- A | B | C | D
  explanation TEXT,
  FOREIGN KEY (exam_id) REFERENCES exams(id)
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  exam_id INTEGER NOT NULL,
  score REAL,
  total_questions INTEGER,
  correct_count INTEGER,
  started_at TEXT DEFAULT (datetime('now')),
  finished_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (exam_id) REFERENCES exams(id)
);

CREATE TABLE IF NOT EXISTS attempt_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  selected_option TEXT,
  is_correct INTEGER,
  FOREIGN KEY (attempt_id) REFERENCES attempts(id),
  FOREIGN KEY (question_id) REFERENCES questions(id)
);
`);

// ---------- SEED DATA (chỉ chạy nếu DB rỗng) ----------
const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;

if (userCount === 0) {
  console.log('Đang tạo dữ liệu mẫu...');

  const insertUser = db.prepare(`
    INSERT INTO users (full_name, email, password_hash, role)
    VALUES (?, ?, ?, ?)
  `);

  const teacherHash = bcrypt.hashSync('teacher123', 10);
  const studentHash = bcrypt.hashSync('student123', 10);
  const adminHash = bcrypt.hashSync('admin123', 10);

  const teacherId = insertUser.run('Cô Lan Anh', 'teacher@demo.com', teacherHash, 'teacher').lastInsertRowid;
  insertUser.run('Học sinh Demo', 'student@demo.com', studentHash, 'student');
  insertUser.run('Quản trị viên', 'admin@demo.com', adminHash, 'admin');

  const insertCourse = db.prepare(`
    INSERT INTO courses (title, description, category, teacher_id, thumbnail, price)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const c1 = insertCourse.run(
    'Luyện thi TSA - Tư duy Toán học',
    'Khóa học giúp học sinh làm quen và luyện tập các dạng câu hỏi tư duy Toán học trong bài thi đánh giá tư duy (TSA).',
    'TSA', teacherId, '/img/course-tsa.svg', 0
  ).lastInsertRowid;

  const c2 = insertCourse.run(
    'Luyện thi HSA - Đánh giá năng lực',
    'Tổng hợp kiến thức và kỹ năng làm bài thi đánh giá năng lực (HSA) theo cấu trúc mới nhất.',
    'HSA', teacherId, '/img/course-hsa.svg', 0
  ).lastInsertRowid;

  const c3 = insertCourse.run(
    'Ôn thi THPT Quốc gia - Toán',
    'Hệ thống hóa kiến thức Toán THPT, luyện đề theo từng chuyên đề bám sát cấu trúc đề thi THPT Quốc gia.',
    'THPT', teacherId, '/img/course-thpt.svg', 0
  ).lastInsertRowid;

  const insertExam = db.prepare(`
    INSERT INTO exams (course_id, title, category, duration_minutes)
    VALUES (?, ?, ?, ?)
  `);

  const e1 = insertExam.run(c1, 'Đề luyện tập TSA số 1', 'TSA', 30).lastInsertRowid;
  const e2 = insertExam.run(c2, 'Đề luyện tập HSA số 1', 'HSA', 30).lastInsertRowid;
  const e3 = insertExam.run(c3, 'Đề luyện tập THPT - Toán số 1', 'THPT', 45).lastInsertRowid;

  const insertQuestion = db.prepare(`
    INSERT INTO questions (exam_id, content, option_a, option_b, option_c, option_d, correct_option, explanation)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Câu hỏi mẫu cho đề TSA
  const tsaQuestions = [
    {
      content: 'Một hình chữ nhật có chiều dài gấp 2 lần chiều rộng. Nếu chu vi của hình chữ nhật là 36cm, diện tích của hình chữ nhật là bao nhiêu?',
      a: '54 cm²', b: '60 cm²', c: '72 cm²', d: '48 cm²',
      correct: 'C',
      explanation: 'Gọi chiều rộng là x, chiều dài là 2x. Chu vi = 2(x + 2x) = 6x = 36 => x = 6. Diện tích = x × 2x = 6 × 12 = 72 cm².'
    },
    {
      content: 'Dãy số 2, 6, 12, 20, 30, ... có quy luật là cộng thêm số chẵn tăng dần. Số tiếp theo trong dãy là?',
      a: '40', b: '42', c: '44', d: '38',
      correct: 'B',
      explanation: 'Hiệu giữa các số liên tiếp là 4, 6, 8, 10, 12 => số tiếp theo = 30 + 12 = 42.'
    },
    {
      content: 'Nếu x + y = 10 và x − y = 4, giá trị của x là?',
      a: '5', b: '6', c: '7', d: '8',
      correct: 'C',
      explanation: 'Cộng hai phương trình: 2x = 14 => x = 7.'
    }
  ];

  tsaQuestions.forEach(q => {
    insertQuestion.run(e1, q.content, q.a, q.b, q.c, q.d, q.correct, q.explanation);
  });

  // Câu hỏi mẫu cho đề HSA
  const hsaQuestions = [
    {
      content: 'Trong các từ sau, từ nào không cùng nhóm nghĩa với các từ còn lại: "vui vẻ", "hân hoan", "phấn khởi", "ưu tư"?',
      a: 'vui vẻ', b: 'hân hoan', c: 'phấn khởi', d: 'ưu tư',
      correct: 'D',
      explanation: '"Ưu tư" mang nghĩa lo lắng, buồn bã, khác với 3 từ còn lại đều thể hiện sự vui vẻ, tích cực.'
    },
    {
      content: 'Một người đi xe máy với vận tốc 40km/h trong 1.5 giờ. Quãng đường người đó đi được là?',
      a: '50km', b: '55km', c: '60km', d: '65km',
      correct: 'C',
      explanation: 'Quãng đường = vận tốc × thời gian = 40 × 1.5 = 60km.'
    },
    {
      content: 'Hiện tượng nào sau đây là hiện tượng vật lý (không phải hóa học)?',
      a: 'Đốt cháy giấy', b: 'Nước đá tan thành nước', c: 'Sắt bị gỉ', d: 'Nến cháy',
      correct: 'B',
      explanation: 'Nước đá tan thành nước chỉ là sự thay đổi trạng thái, không tạo ra chất mới nên là hiện tượng vật lý.'
    }
  ];

  hsaQuestions.forEach(q => {
    insertQuestion.run(e2, q.content, q.a, q.b, q.c, q.d, q.correct, q.explanation);
  });

  // Câu hỏi mẫu cho đề THPT
  const thptQuestions = [
    {
      content: 'Tập nghiệm của phương trình x² − 5x + 6 = 0 là?',
      a: '{1, 6}', b: '{2, 3}', c: '{-2, -3}', d: '{2, -3}',
      correct: 'B',
      explanation: 'Phân tích: x² − 5x + 6 = (x−2)(x−3) = 0 => x = 2 hoặc x = 3.'
    },
    {
      content: 'Đạo hàm của hàm số y = x³ − 3x² + 2 là?',
      a: '3x² − 6x', b: '3x² − 3x', c: 'x² − 6x', d: '3x² − 6x + 2',
      correct: 'A',
      explanation: "y' = 3x² − 6x (đạo hàm của hằng số 2 là 0)."
    },
    {
      content: 'Giới hạn lim(x→0) (sin x)/x bằng?',
      a: '0', b: '1', c: '∞', d: 'không xác định',
      correct: 'B',
      explanation: 'Đây là giới hạn cơ bản trong giải tích, lim(x→0) sin(x)/x = 1.'
    }
  ];

  thptQuestions.forEach(q => {
    insertQuestion.run(e3, q.content, q.a, q.b, q.c, q.d, q.correct, q.explanation);
  });

  console.log('Đã tạo xong dữ liệu mẫu.');
  console.log('--- Tài khoản demo ---');
  console.log('Học sinh: student@demo.com / student123');
  console.log('Giáo viên: teacher@demo.com / teacher123');
  console.log('Admin:    admin@demo.com / admin123');
}

module.exports = db;
