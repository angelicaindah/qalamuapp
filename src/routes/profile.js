const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/me', auth, async (req, res, next) => {
  try {
    const u = await db.get(
      'SELECT id, name, email, username, gender, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!u) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json(u);
  } catch (err) {
    next(err);
  }
});

module.exports = router;