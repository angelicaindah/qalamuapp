const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const db = require('../db');

const router = express.Router();
const tooMany = (message) => (req, res) => res.status(429).json({ message });

// Pembatas per alamat IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooMany('Terlalu banyak percobaan login. Coba lagi dalam 15 menit.'),
});
// Pembatas per email: tetap berlaku walaupun penyerang mengganti-ganti IP (mis. memalsukan X-Forwarded-For)
const loginEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30, // harus di atas MAX_FAILED agar kunci 3 menit tidak berubah jadi blokir 15 menit
  skipSuccessfulRequests: true,
  standardHeaders: false,
  legacyHeaders: false,
  keyGenerator: (req) => 'email:' + String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 254),
  handler: tooMany('Terlalu banyak percobaan login. Coba lagi dalam 15 menit.'),
});
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.REGISTER_LIMIT) || 150,
  standardHeaders: true,
  legacyHeaders: false,
  handler: tooMany('Terlalu banyak pendaftaran dari alamat ini. Coba lagi nanti.'),
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: false,
  legacyHeaders: false,
  keyGenerator: (req) => 'reset:' + String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 254),
  handler: tooMany('Terlalu banyak percobaan. Coba lagi dalam 15 menit atau minta bantuan guru.'),
});
const MAX_FAILED = 7; // salah sandi sebanyak ini = akun dikunci sementara
const LOCK_SECONDS = 3 * 60;
const locked = (res, retryAfter) =>
  res.status(429).json({ message: 'Terlalu sering salah sandi. Tunggu sebentar, lalu coba lagi.', retryAfter });
const PASSWORD_RULE = 'Kata sandi minimal 8 karakter, mengandung 1 huruf besar dan 1 angka';
const passwordError = (pw) => {
  if (pw.length < 8 || !/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) return PASSWORD_RULE;
  // bcrypt hanya membaca 72 byte pertama; sisanya diam-diam diabaikan
  if (Buffer.byteLength(pw, 'utf8') > 72) return 'Kata sandi maksimal 72 karakter';
  return null;
};
const normalizeName = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ['siswa', 'guru', 'admin'];
const sign = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '7d' });

// Hash pembanding agar waktu respons login sama baik email ada maupun tidak (mencegah enumerasi lewat waktu)
const DUMMY_HASH = bcrypt.hashSync('kata-sandi-pembanding', 10);

router.post('/register', registerLimiter, async (req, res, next) => {
  try {
    const { name: rawName, email: rawEmail, password, role: rawRole, admin_code } = req.body || {};
    if (typeof rawName !== 'string' || typeof rawEmail !== 'string' || typeof password !== 'string')
      return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi' });
    const name = rawName.trim();
    const email = rawEmail.trim();
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi' });
    if (name.length > 100) return res.status(400).json({ message: 'Nama maksimal 100 karakter' });
    if (email.length > 254 || !EMAIL_RE.test(email))
      return res.status(400).json({ message: 'Format email tidak valid' });
    const pwError = passwordError(password);
    if (pwError) return res.status(400).json({ message: pwError });

    const role = rawRole === undefined || rawRole === '' || rawRole === 'user' ? 'siswa' : rawRole;
    if (!ROLES.includes(role)) return res.status(400).json({ message: "Peran harus 'siswa', 'guru', atau 'admin'" });
    // Peran guru dan admin hanya bisa didaftarkan dengan kode rahasia dari server.
    // Tanpa kode di .env, pendaftaran peran itu ditutup (admin dapat menaikkan peran lewat panel Kelola Akun).
    const codes = { admin: process.env.ADMIN_CODE, guru: process.env.GURU_CODE };
    if (role !== 'siswa') {
      if (!codes[role])
        return res.status(403).json({ message: `Pendaftaran ${role} belum diaktifkan di server` });
      if (typeof admin_code !== 'string' || admin_code !== codes[role])
        return res.status(403).json({ message: `Kode ${role} salah` });
    }

    const exists = await db.get('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (exists) return res.status(409).json({ message: 'Email sudah terdaftar' });

    const hash = await bcrypt.hash(password, 10);
    let created;
    try {
      created = await db.get(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id',
        [name, email.toLowerCase(), hash, role]
      );
    } catch (err) {
      // Dua pendaftaran bersamaan dengan email sama: yang kedua kalah di batas UNIQUE database
      if (err.code === '23505') return res.status(409).json({ message: 'Email sudah terdaftar' });
      throw err;
    }
    const user = { id: created.id, email: email.toLowerCase() };

    res.status(201).json({
      message: 'Akun dibuat.',
      token: sign(user),
      user: { id: user.id, name, email: user.email, role },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', loginLimiter, loginEmailLimiter, async (req, res, next) => {
  try {
    const { email, password, role: wantedRole } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password)
      return res.status(400).json({ message: 'Email dan kata sandi wajib diisi' });

    const user = await db.get('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    const wait = user && user.locked_until ? Math.ceil((user.locked_until - Date.now()) / 1000) : 0;
    if (wait > 0) return locked(res, Math.min(wait, LOCK_SECONDS));
    const ok = await bcrypt.compare(password.slice(0, 200), user ? user.password_hash : DUMMY_HASH);
    if (!user || !ok) {
      if (user) {
        // Hitungan diulang dari 0 setiap kali kunci dipasang
        const row = await db.get(
          `UPDATE users SET
             failed_logins = CASE WHEN failed_logins + 1 >= $2 THEN 0 ELSE failed_logins + 1 END,
             locked_until = CASE WHEN failed_logins + 1 >= $2 THEN NOW() + make_interval(secs => $3) ELSE NULL END
           WHERE id = $1 RETURNING locked_until`,
          [user.id, MAX_FAILED, LOCK_SECONDS]
        );
        if (row.locked_until) return locked(res, LOCK_SECONDS);
      }
      return res.status(401).json({ message: 'Email atau kata sandi salah' });
    }
    if (user.failed_logins || user.locked_until)
      await db.query('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = $1', [user.id]);

    const normalizedWanted = wantedRole === 'user' ? 'siswa' : wantedRole;
    if (normalizedWanted !== undefined && normalizedWanted !== user.role)
            return res.status(403).json({
        message:
          user.role === 'admin'
            ? 'Akun admin masuk lewat halaman khusus: qalamuapp.online/login?panel=pengelola'
            : `Akun ini terdaftar sebagai "${user.role}". Pilih peran "${user.role}" saat masuk.`,
      });

    res.json({
      token: sign(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        gender: user.gender,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Lupa Sandi: nama lengkap harus cocok dengan email
router.post('/reset-password', resetLimiter, async (req, res, next) => {
  try {
    const { email, name, password } = req.body || {};
    if (typeof email !== 'string' || typeof name !== 'string' || typeof password !== 'string' || !email.trim() || !name.trim())
      return res.status(400).json({ message: 'Email, nama, dan kata sandi baru wajib diisi' });
    const pwError = passwordError(password);
    if (pwError) return res.status(400).json({ message: pwError });

    const user = await db.get('SELECT id, name, failed_logins FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    if (!user || normalizeName(user.name) !== normalizeName(name))
      return res.status(403).json({ message: 'Belum bisa ganti sandi. Cek lagi data yang kamu isi, atau minta bantuan.' });

    const hash = await bcrypt.hash(password, 10);
    await db.query('UPDATE users SET password_hash = $1, failed_logins = 0, locked_until = NULL WHERE id = $2', [hash, user.id]);
    res.json({ message: 'Sandi baru sudah disimpan. Silakan masuk.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;