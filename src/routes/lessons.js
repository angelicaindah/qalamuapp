const express = require('express');
const { rateLimit } = require('express-rate-limit');
const db = require('../db');
const auth = require('../middleware/auth');
const { lessons, publicLesson } = require('../data/lessons');

const router = express.Router();
router.use(auth);

// Mencegah tabel riwayat nilai dibanjiri pengiriman kuis berulang
const quizLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user.id),
  handler: (req, res) => res.status(429).json({ message: 'Terlalu banyak pengiriman kuis. Coba lagi beberapa menit lagi.' }),
});

const find = (id) => lessons.find((l) => String(l.id) === String(id));

// Daftar bab + nilai terbaik pengguna
router.get('/', async (req, res, next) => {
  try {
    const stats = await db.all(
      `SELECT chapter_id, CAST(MAX(score) AS INTEGER) AS best_score, CAST(COUNT(*) AS INTEGER) AS attempts
       FROM quiz_results WHERE user_id = $1 GROUP BY chapter_id`,
      [req.user.id]
    );
    const byChapter = Object.fromEntries(stats.map((s) => [s.chapter_id, s]));
    res.json(
      lessons.map((l) => ({
        id: l.id,
        title_ar: l.title_ar,
        title_id: l.title_id,
        summary: l.summary,
        question_count: l.questions.length,
        best_score: byChapter[l.id] ? byChapter[l.id].best_score : null,
        attempts: byChapter[l.id] ? byChapter[l.id].attempts : 0,
      }))
    );
  } catch (err) {
    next(err);
  }
});

// Riwayat nilai kuis milik pengguna yang sedang login
router.get('/results', async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT id, chapter_id, chapter_title, score, correct, total, created_at
       FROM quiz_results WHERE user_id = $1 ORDER BY created_at DESC, id DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.delete('/results/:id', async (req, res, next) => {
  try {
    if (!/^\d{1,9}$/.test(req.params.id)) return res.status(404).json({ message: 'Data tidak ditemukan' });
    const del = await db.query('DELETE FROM quiz_results WHERE id = $1 AND user_id = $2', [
      req.params.id,
      req.user.id,
    ]);
    if (!del.rowCount) return res.status(404).json({ message: 'Data tidak ditemukan' });
    res.json({ message: 'Riwayat dihapus' });
  } catch (err) {
    next(err);
  }
});

// Isi materi satu bab + soal kuis (tanpa kunci jawaban)
router.get('/:id', (req, res) => {
  const l = find(req.params.id);
  if (!l) return res.status(404).json({ message: 'Materi tidak ditemukan' });
  res.json(publicLesson(l));
});

// Kumpulkan jawaban kuis: dinilai di server, nilai disimpan ke riwayat
router.post('/:id/quiz', quizLimiter, async (req, res, next) => {
  try {
    const l = find(req.params.id);
    if (!l) return res.status(404).json({ message: 'Materi tidak ditemukan' });
    const { answers } = req.body || {};
    if (!Array.isArray(answers) || answers.length !== l.questions.length)
      return res.status(400).json({ message: `Jawaban harus berisi ${l.questions.length} soal` });

    const review = l.questions.map((qn, i) => {
      const chosen = Number.isInteger(answers[i]) && answers[i] >= 0 && answers[i] < qn.options.length ? answers[i] : null;
      return { chosen, correct_index: qn.answer, is_correct: chosen === qn.answer, explanation: qn.explain };
    });
    const correct = review.filter((r) => r.is_correct).length;
    const total = l.questions.length;
    const score = Math.round((correct / total) * 100);

    const saved = await db.get(
      `INSERT INTO quiz_results (user_id, chapter_id, chapter_title, score, correct, total)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, created_at`,
      [req.user.id, l.id, `Bab ${l.id}: ${l.title_id}`, score, correct, total]
    );
    res.status(201).json({ id: saved.id, created_at: saved.created_at, score, correct, total, review });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
