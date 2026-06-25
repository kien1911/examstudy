const express = require('express');
const db = require('../db/database');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Trang làm bài thi
router.get('/exams/:id/take', requireLogin, (req, res) => {
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.id);
  if (!exam) {
    return res.status(404).render('error', { message: 'Không tìm thấy đề thi.', user: req.session.user });
  }

  const questions = db.prepare(`
    SELECT id, content, option_a, option_b, option_c, option_d
    FROM questions WHERE exam_id = ?
  `).all(exam.id);

  res.render('exam-take', { exam, questions });
});

// Nộp bài thi -> tính điểm, lưu kết quả vào DB
router.post('/exams/:id/submit', requireLogin, (req, res) => {
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.id);
  if (!exam) {
    return res.status(404).render('error', { message: 'Không tìm thấy đề thi.', user: req.session.user });
  }

  const questions = db.prepare('SELECT * FROM questions WHERE exam_id = ?').all(exam.id);

  const attempt = db.prepare(`
    INSERT INTO attempts (user_id, exam_id, total_questions, finished_at)
    VALUES (?, ?, ?, datetime('now'))
  `).run(req.session.user.id, exam.id, questions.length);

  const attemptId = attempt.lastInsertRowid;

  let correctCount = 0;
  const insertAnswer = db.prepare(`
    INSERT INTO attempt_answers (attempt_id, question_id, selected_option, is_correct)
    VALUES (?, ?, ?, ?)
  `);

  questions.forEach(q => {
    const selected = req.body[`question_${q.id}`] || null;
    const isCorrect = selected === q.correct_option ? 1 : 0;
    if (isCorrect) correctCount++;
    insertAnswer.run(attemptId, q.id, selected, isCorrect);
  });

  const score = questions.length > 0 ? (correctCount / questions.length) * 10 : 0;

  db.prepare(`
    UPDATE attempts SET score = ?, correct_count = ? WHERE id = ?
  `).run(score, correctCount, attemptId);

  res.redirect(`/attempts/${attemptId}/result`);
});

// Xem kết quả chi tiết của 1 lần làm bài
router.get('/attempts/:id/result', requireLogin, (req, res) => {
  const attempt = db.prepare(`
    SELECT attempts.*, exams.title AS exam_title, exams.category
    FROM attempts JOIN exams ON attempts.exam_id = exams.id
    WHERE attempts.id = ?
  `).get(req.params.id);

  if (!attempt || attempt.user_id !== req.session.user.id) {
    return res.status(404).render('error', { message: 'Không tìm thấy kết quả.', user: req.session.user });
  }

  const answers = db.prepare(`
    SELECT attempt_answers.*, questions.content, questions.option_a, questions.option_b,
           questions.option_c, questions.option_d, questions.correct_option, questions.explanation
    FROM attempt_answers
    JOIN questions ON attempt_answers.question_id = questions.id
    WHERE attempt_answers.attempt_id = ?
  `).all(attempt.id);

  res.render('exam-result', { attempt, answers });
});

module.exports = router;
