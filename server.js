require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const path = require('path');

const db = require('./db/database'); // khởi tạo & seed database
const { attachUser } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const examRoutes = require('./routes/exams');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// ----- View engine -----
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ----- Middleware -----
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: path.join(__dirname, 'db') }),
  secret: process.env.SESSION_SECRET || 'fallback-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 } // 7 ngày
}));

app.use(attachUser);

// ----- Trang chủ -----
app.get('/', (req, res) => {
  const featuredCourses = db.prepare(`
    SELECT courses.*, users.full_name AS teacher_name
    FROM courses LEFT JOIN users ON courses.teacher_id = users.id
    ORDER BY courses.created_at DESC LIMIT 6
  `).all();

  const stats = {
    totalCourses: db.prepare('SELECT COUNT(*) AS c FROM courses').get().c,
    totalStudents: db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get().c,
    totalExams: db.prepare('SELECT COUNT(*) AS c FROM exams').get().c
  };

  res.render('home', { featuredCourses, stats });
});

// ----- Routes -----
app.use('/', authRoutes);
app.use('/', courseRoutes);
app.use('/', examRoutes);
app.use('/', dashboardRoutes);

// ----- 404 -----
app.use((req, res) => {
  res.status(404).render('error', { message: 'Không tìm thấy trang yêu cầu.', user: req.session.user || null });
});

app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});
