const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { GEMINI_MODEL } = require('../geminiKeys');

// Status koneksi key Gemini milik pengguna yang login, plus statistik pemakaian (agregat global, tanpa key).
// Pengelolaan key per pengguna ada di /api/gemini-keys.
const router = express.Router();
router.use(auth);

router.get('/status', async (req, res, next) => {
  try {
    const row = await db.get(
      'SELECT id, key_last4 FROM gemini_keys WHERE user_id = $1 AND is_active = TRUE ORDER BY id DESC LIMIT 1',
      [req.user.id]
    );
    const envKey = !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
    res.json({
      model: GEMINI_MODEL,
      connected: !!row || envKey,
      source: row ? 'user' : envKey ? 'env' : 'mock',
      key_hint: row ? `••••${row.key_last4}` : null,
    });
  } catch (err) {
    next(err);
  }
});

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Pemakaian per hari (zona waktu server) untuk N hari terakhir
router.get('/usage', async (req, res, next) => {
  try {
    const days = Math.min(90, Math.max(1, parseInt(req.query.days, 10) || 14));
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    const rows = await db.all(
      'SELECT created_at, ok, total_tokens FROM gemini_usage WHERE created_at >= $1 ORDER BY created_at',
      [start]
    );
    const series = [];
    const byDay = new Map();
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const item = { date: dayKey(d), requests: 0, errors: 0, tokens: 0 };
      series.push(item);
      byDay.set(item.date, item);
    }
    for (const r of rows) {
      const item = byDay.get(dayKey(new Date(r.created_at)));
      if (!item) continue;
      item.requests += 1;
      if (!r.ok) item.errors += 1;
      item.tokens += Number(r.total_tokens) || 0;
    }
    const sum = (f) => series.reduce((a, d) => a + d[f], 0);
    res.json({
      model: GEMINI_MODEL,
      days,
      series,
      totals: { requests: sum('requests'), errors: sum('errors'), tokens: sum('tokens'), today: series[series.length - 1].requests },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
