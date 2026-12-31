const express = require('express');
const path = require('path');
const db = require('../db');
const auth = require('../middleware/auth');
const { uploadDir, removeFile } = require('../uploads');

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

// ---------- Rekap validasi guru (penilaian terbaru per koreksi) ----------
router.get('/validations', async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT v.correction_id, v.created_at, s.name AS siswa, g.name AS guru,
              v.decision, c.score AS skor_ai,
              COALESCE(v.final_score, CASE WHEN v.decision = 'disetujui' THEN c.score END) AS nilai_akhir, v.skor_baca, v.skor_koreksi, v.skor_penjelasan, v.notes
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