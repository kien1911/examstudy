const express = require('express');
const db = require('../db/database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Danh sách khóa học (lọc theo category nếu có)
router.get('/courses', (req, res) => {
  const { category } = req.query;
  let courses;
  if (category && ['TSA', 'HSA', 'THPT'].includes(category)) {
    courses = db.prepare(`
      SELECT courses.*, users.full_name AS teacher_name
      FROM courses LEFT JOIN users ON courses.teacher_id = users.id
      WHERE category = ? ORDER BY courses.created_at DESC
    `).all(category);
  } else {
    courses = db.prepare(`
      SELECT courses.*, users.full_name AS teacher_name
      FROM courses LEFT JOIN users ON courses.teacher_id = users.id
      ORDER BY courses.created_at DESC
    `).all();
  }
  res.render('courses', { courses, activeCategory: category || 'all' });
});

// Chi tiết khóa học
router.get('/courses/:id', (req, res) => {
  const course = db.prepare(`
    SELECT courses.*, users.full_name AS teacher_name
    FROM courses LEFT JOIN users ON courses.teacher_id = users.id
    WHERE courses.id = ?
  `).get(req.params.id);

  if (!course) {
    return res.status(404).render('error', { message: 'Không tìm thấy khóa học.', user: req.session.user || null });
  }

  const exams = db.prepare('SELECT * FROM exams WHERE course_id = ?').all(course.id);

  let isEnrolled = false;
  if (req.session.user) {
    const enrollment = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
      .get(req.session.user.id, course.id);
    isEnrolled = !!enrollment;
  }

  res.render('course-detail', { course, exams, isEnrolled });
});

// Đăng ký học (enroll) - yêu cầu đăng nhập
router.post('/courses/:id/enroll', requireLogin, (req, res) => {
  const courseId = req.params.id;
  const userId = req.session.user.id;

  const existing = db.prepare('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?')
    .get(userId, courseId);

  if (!existing) {
    db.prepare('INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)').run(userId, courseId);
  }

  res.redirect(`/courses/${courseId}`);
});

module.exports = router;
