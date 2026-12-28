const express = require('express');
const path = require('path');
const db = require('../db');
const auth = require('../middleware/auth');
const { uploadDir, removeFile } = require('../uploads');
const { encrypt, decrypt } = require('../secret');
const { GEMINI_MODEL, verifyKey } = require('../geminiKeys');

const router = express.Router();
router.use(auth, auth.requireRole('admin'));
router.param('id', auth.validId);

router.get('/users', async (req, res, next) => {
  try {
    const rows = await db.all(
      'SELECT id, name, email, username, role, created_at FROM users ORDER BY id DESC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body || {};
    if (!['siswa', 'guru', 'admin'].includes(role))
      return res.status(400).json({ message: 'Role tidak valid' });
    // Mencegah sistem kehilangan admin: admin tidak boleh mengubah peran dirinya sendiri
    if (Number(req.params.id) === req.user.id && role !== req.user.role)
      return res.status(400).json({ message: 'Tidak dapat mengubah peran akun sendiri' });
    const upd = await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, req.params.id]);
    if (!upd.rowCount) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    res.json({ message: 'Role pengguna diperbarui', role });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (Number(req.params.id) === req.user.id)
      return res.status(400).json({ message: 'Tidak dapat menghapus akun sendiri' });
    // Foto koreksi milik akun ini ikut dihapus dari disk (barisnya terhapus otomatis lewat ON DELETE CASCADE)
    const photos = await db.all('SELECT image_path FROM corrections WHERE user_id = $1', [req.params.id]);
    const del = await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    if (!del.rowCount) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    for (const p of photos) removeFile(path.join(uploadDir, path.basename(p.image_path)));
    res.json({ message: 'Akun dihapus' });
  } catch (err) {
    next(err);
  }
});

// ---------- CRUD API key Gemini (model dikunci ke gemini-2.5-flash; key tidak pernah dikirim utuh ke klien) ----------
const bad = (message) => Object.assign(new Error(message), { expose: true });
const present = (r) => ({
  id: r.id, key_hint: `••••${r.key_last4}`, is_active: !!r.is_active,
  model: GEMINI_MODEL, created_at: r.created_at, updated_at: r.updated_at,
});
const cleanKey = (v) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < 20 || s.length > 200 || /\s/.test(s)) throw bad('API key tidak valid');
  return s;
};
const KEY_COLS = 'id, key_last4, is_active, created_at, updated_at';

router.get('/gemini-keys', async (req, res, next) => {
  try {
    res.json({ model: GEMINI_MODEL, keys: (await db.all(`SELECT ${KEY_COLS} FROM gemini_keys ORDER BY id DESC`)).map(present) });
  } catch (err) {
    next(err);
  }
});

// Connect baru: key diverifikasi ke Gemini dulu; hanya key yang diterima yang disimpan, lalu langsung aktif
router.post('/gemini-keys', async (req, res, next) => {
  try {
    const key = cleanKey(req.body?.api_key);
    await verifyKey(key);
    const r = await db.query(
      'INSERT INTO gemini_keys (api_key_enc, key_last4, created_by) VALUES ($1,$2,$3)',
      [encrypt(key), key.slice(-4), req.user.id]
    );
    await db.query('UPDATE gemini_keys SET is_active = (id = $1)', [r.insertId]);
    res.status(201).json(present(await db.get(`SELECT ${KEY_COLS} FROM gemini_keys WHERE id = $1`, [r.insertId])));
  } catch (err) {
    next(err);
  }
});

// Connect ulang key tersimpan: verifikasi lagi ke Gemini, lalu jadikan satu-satunya key aktif
router.post('/gemini-keys/:id/connect', async (req, res, next) => {
  try {
    const row = await db.get('SELECT id, api_key_enc FROM gemini_keys WHERE id = $1', [req.params.id]);
    if (!row) return res.status(404).json({ message: 'API key tidak ditemukan' });
    let key;
    try {
      key = decrypt(row.api_key_enc);
    } catch {
      return res.status(400).json({ message: 'Key tersimpan tidak bisa dibuka (JWT_SECRET berubah). Ubah key ini dan masukkan ulang.' });
    }
    await verifyKey(key);
    await db.query('UPDATE gemini_keys SET is_active = (id = $1)', [row.id]);
    res.json(present(await db.get(`SELECT ${KEY_COLS} FROM gemini_keys WHERE id = $1`, [row.id])));
  } catch (err) {
    next(err);
  }
});

// Ganti key (diverifikasi dulu) atau putuskan koneksi (is_active:false)
router.patch('/gemini-keys/:id', async (req, res, next) => {
  try {
    const row = await db.get('SELECT id FROM gemini_keys WHERE id = $1', [req.params.id]);
    if (!row) return res.status(404).json({ message: 'API key tidak ditemukan' });
    const b = req.body || {};
    const key = b.api_key !== undefined ? cleanKey(b.api_key) : null;
    if (key) await verifyKey(key);
    if (key) await db.query('UPDATE gemini_keys SET api_key_enc = $1, key_last4 = $2 WHERE id = $3', [encrypt(key), key.slice(-4), row.id]);
    if (b.is_active === false) await db.query('UPDATE gemini_keys SET is_active = 0 WHERE id = $1', [row.id]);
    res.json(present(await db.get(`SELECT ${KEY_COLS} FROM gemini_keys WHERE id = $1`, [row.id])));
  } catch (err) {
    next(err);
  }
});

router.delete('/gemini-keys/:id', async (req, res, next) => {
  try {
    const del = await db.query('DELETE FROM gemini_keys WHERE id = $1', [req.params.id]);
    if (!del.rowCount) return res.status(404).json({ message: 'API key tidak ditemukan' });
    res.json({ message: 'API key dihapus' });
  } catch (err) {
    next(err);
  }
});

// ---------- Rekap validasi guru (penilaian terbaru per koreksi) ----------
router.get('/validations', async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT v.correction_id, v.created_at, s.name AS siswa, g.name AS guru,
              v.decision, v.skor_baca, v.skor_koreksi, v.skor_penjelasan, v.notes
       FROM expert_validations v
       JOIN (
         SELECT correction_id, MAX(id) AS id FROM expert_validations GROUP BY correction_id
       ) latest ON latest.id = v.id
       JOIN corrections c ON c.id = v.correction_id
       JOIN users s ON s.id = c.user_id
       LEFT JOIN users g ON g.id = v.guru_id
       WHERE c.ai_model IS NULL OR c.ai_model <> 'mock'
       ORDER BY v.correction_id, v.id DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
