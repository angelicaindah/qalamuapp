const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth, auth.requireRole('guru', 'admin'));
router.param('id', auth.validId);

router.get('/students', async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT u.id, u.name, u.email, u.username,
              COUNT(c.id)::int AS total_corrections,
              ROUND(AVG(c.score))::int AS average_score
       FROM users u
       LEFT JOIN corrections c ON c.user_id = u.id
       WHERE u.role = 'siswa'
       GROUP BY u.id
       ORDER BY u.id DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Hanya riwayat milik siswa; data akun guru/admin tidak bisa dibuka lewat endpoint ini
router.get('/students/:id/corrections', async (req, res, next) => {
  try {
    const student = await db.get("SELECT id FROM users WHERE id = $1 AND role = 'siswa'", [req.params.id]);
    if (!student) return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    const rows = await db.all(
      `SELECT id, recognized_text, corrected_text, score, feedback, total_words, correct_words, mistakes, created_at
       FROM corrections WHERE user_id = $1 ORDER BY id DESC LIMIT 20`,
      [req.params.id]
    );
    // kolom mistakes disimpan sebagai teks JSON, diubah kembali menjadi daftar
    res.json(rows.map((r) => {
      let mistakes = [];
      try {
        mistakes = JSON.parse(r.mistakes || '[]');
      } catch {
        mistakes = [];
      }
      return { ...r, mistakes };
    }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
