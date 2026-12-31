const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { CATEGORIES } = require('../services/correction');

const router = express.Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT c.score, c.total_words, c.mistakes, v.decision, COALESCE(v.final_score, CASE WHEN v.decision = 'disetujui' THEN c.score END) AS nilai
       FROM corrections c
       LEFT JOIN expert_validations v ON v.id = (SELECT MAX(id) FROM expert_validations WHERE correction_id = c.id)
       WHERE c.user_id = $1`,
      [req.user.id]
    );

    // Siswa: hanya yang sudah dinilai guru. Kategori hanya dari koreksi AI yang disetujui guru.
    const siswa = req.user.role === 'siswa';
    const graded = siswa ? rows.filter((r) => r.decision) : rows;
    const scores = graded.map((r) => (siswa ? r.nilai : r.score)).filter((n) => Number.isFinite(n));
    const average_score = scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;

    const errors = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    let words = 0;
    for (const r of siswa ? graded.filter((g) => g.decision === 'disetujui') : rows) {
      if (!r.total_words) continue;
      words += r.total_words;
      let list = [];
      try {
        list = r.mistakes ? JSON.parse(r.mistakes) : [];
      } catch {
        list = [];
      }
      if (!Array.isArray(list)) list = [];
      for (const m of list)
        if (m && typeof m === 'object' && Object.hasOwn(errors, m.category)) errors[m.category]++;
    }

    const categories = CATEGORIES.map((name) => ({
      name,
      score: words ? Math.max(0, Math.round(100 * (1 - errors[name] / words))) : null,
    }));

    res.json({ average_score, total_corrections: graded.length, pending: rows.length - graded.length, categories });
  } catch (err) {
    next(err);
  }
});

module.exports = router;