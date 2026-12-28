const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/today', auth, async (req, res, next) => {
  try {
    const countRow = await db.get('SELECT CAST(COUNT(*) AS INTEGER) AS c FROM reminders');
    const total = countRow ? countRow.c : 0;
    if (!total) return res.json(null);
    const dayNumber = Math.floor((Date.now() + 7 * 3600 * 1000) / 86400000);
    const row = await db.get('SELECT * FROM reminders ORDER BY id LIMIT 1 OFFSET $1', [dayNumber % total]);
    res.json(row);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
