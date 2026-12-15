const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
const USERNAME_RE = /^[A-Za-z0-9._]+$/;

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

router.put('/profile', auth, async (req, res, next) => {
  try {
    const { username: rawUsername, gender } = req.body || {};
    if (typeof rawUsername !== 'string' || typeof gender !== 'string' || !rawUsername.trim() || !gender)
      return res.status(400).json({ message: 'Nama pengguna dan jenis kelamin wajib diisi' });
    const username = rawUsername.trim();
    if (username.length < 3 || username.length > 30)
      return res.status(400).json({ message: 'Nama pengguna harus 3 sampai 30 karakter' });
    if (!USERNAME_RE.test(username))
      return res.status(400).json({
        message: 'Nama pengguna hanya boleh berisi huruf, angka, titik, dan garis bawah',
      });
    if (!['laki-laki', 'perempuan'].includes(gender))
      return res.status(400).json({ message: "Jenis kelamin harus 'laki-laki' atau 'perempuan'" });

    const taken = await db.get(
      'SELECT id FROM users WHERE LOWER(username) = LOWER($1) AND id != $2',
      [username, req.user.id]
    );
    if (taken) return res.status(409).json({ message: 'Nama pengguna sudah dipakai' });

    try {
      await db.query('UPDATE users SET username = $1, gender = $2 WHERE id = $3', [
        username, gender, req.user.id,
      ]);
    } catch (err) {
      // Dua orang memilih nama yang sama bersamaan: yang kalah mendapat 409, bukan 500
      if (err.code === '23505') return res.status(409).json({ message: 'Nama pengguna sudah dipakai' });
      throw err;
    }
    res.json({ message: 'Profil diperbarui', username, gender });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
