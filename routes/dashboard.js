const express = require('express');
const db = require('../db/database');
const { requireLogin, requireRole } = require('../middleware/auth');

const router = express.Router();

// Dashboard học sinh
router.get('/dashboard', requireLogin, (req, res) => {
  const userId = req.session.user.id;

  const enrolledCourses = db.prepare(`
    SELECT courses.*, enrollments.progress, enrollments.enrolled_at
    FROM enrollments JOIN courses ON enrollments.course_id = courses.id
    WHERE enrollments.user_id = ?
    ORDER BY enrollments.enrolled_at DESC
  `).all(userId);

  const recentAttempts = db.prepare(`
    SELECT attempts.*, exams.title AS exam_title, exams.category
    FROM attempts JOIN exams ON attempts.exam_id = exams.id
    WHERE attempts.user_id = ?
    ORDER BY attempts.started_at DESC
    LIMIT 10
  `).all(userId);

  const stats = db.prepare(`
    SELECT COUNT(*) AS total_attempts, AVG(score) AS avg_score
    FROM attempts WHERE user_id = ? AND score IS NOT NULL
  `).get(userId);

  res.render('dashboard', { enrolledCourses, recentAttempts, stats });
});

// Dashboard giáo viên
router.get('/teacher/dashboard', requireLogin, requireRole('teacher', 'admin'), (req, res) => {
  const teacherId = req.session.user.id;

  const myCourses = db.prepare(`
    SELECT courses.*,
      (SELECT COUNT(*) FROM enrollments WHERE enrollments.course_id = courses.id) AS student_count
    FROM courses WHERE teacher_id = ?
    ORDER BY created_at DESC
  `).all(teacherId);

  res.render('teacher-dashboard', { myCourses });
});

// Dashboard admin
router.get('/admin/dashboard', requireLogin, requireRole('admin'), (req, res) => {
  const totalUsers = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get().c;
  const totalTeachers = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'teacher'").get().c;
  const totalCourses = db.prepare('SELECT COUNT(*) AS c FROM courses').get().c;
  const totalAttempts = db.prepare('SELECT COUNT(*) AS c FROM attempts').get().c;

  const recentUsers = db.prepare(`
    SELECT id, full_name, email, role, created_at FROM users
    ORDER BY created_at DESC LIMIT 10
  `).all();

  res.render('admin-dashboard', {
    totalUsers, totalTeachers, totalCourses, totalAttempts, recentUsers
  });
});

module.exports = router;
