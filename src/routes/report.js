const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { CATEGORIES } = require('../services/correction');

const router = express.Router();

router.get('/', auth, async (req, res, next) => {
  try {
    const rows = await db.all(
      'SELECT score, total_words, mistakes FROM corrections WHERE user_id = $1',
      [req.user.id]
    );

    const scores = rows.map((r) => r.score).filter((n) => Number.isFinite(n));
    const average_score = scores.length
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;

    const errors = Object.fromEntries(CATEGORIES.map((c) => [c, 0]));
    let words = 0;
    for (const r of rows) {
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

    res.json({ average_score, total_corrections: rows.length, categories });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
