const express = require('express');
const fs = require('fs');
const path = require('path');
const { uploadDir } = require('../uploads');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth, auth.requireRole('guru', 'admin'));
router.param('id', auth.validId);

router.get('/students', async (req, res, next) => {
  try {
    const rows = await db.all(
      `SELECT u.id, u.name, u.email, u.username,
              CAST(COUNT(c.id) AS INTEGER) AS total_corrections,
              CAST(ROUND(AVG(COALESCE(v.final_score, CASE WHEN v.decision = 'disetujui' THEN c.score END))) AS INTEGER) AS average_score
       FROM users u
       LEFT JOIN corrections c ON c.user_id = u.id
       LEFT JOIN expert_validations v ON v.id = (SELECT MAX(id) FROM expert_validations WHERE correction_id = c.id)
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
      `SELECT c.id, c.recognized_text, c.corrected_text, c.score, c.feedback, c.total_words, c.correct_words,
              c.mistakes, c.created_at, COALESCE(v.final_score, CASE WHEN v.decision = 'disetujui' THEN c.score END) AS nilai_akhir
       FROM corrections c
       LEFT JOIN expert_validations v ON v.id = (SELECT MAX(id) FROM expert_validations WHERE correction_id = c.id)
       WHERE c.user_id = $1 ORDER BY c.id DESC LIMIT 20`,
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

// ---------- Expert Judgement ----------
const DECISIONS = ['disetujui', 'revisi', 'ditolak'];
const SCORES = ['skor_baca', 'skor_koreksi', 'skor_penjelasan'];
// Hanya koreksi milik siswa yang bisa dinilai
const findReview = (id) =>
  db.get(
    `SELECT c.*, u.name AS student_name FROM corrections c
     JOIN users u ON u.id = c.user_id AND u.role = 'siswa' WHERE c.id = $1`,
    [id]
  );
const notFound = (res) => res.status(404).json({ message: 'Data tidak ditemukan' });

router.get('/reviews', async (req, res, next) => {
  try {
    const done = req.query.status === 'done';
    res.json(await db.all(
      `SELECT c.id, c.corrected_text, c.created_at, c.ai_model, u.name AS student_name, v.decision
       FROM corrections c
       JOIN users u ON u.id = c.user_id AND u.role = 'siswa'
       LEFT JOIN expert_validations v ON v.id = (
         SELECT MAX(v2.id) FROM expert_validations v2 WHERE v2.correction_id = c.id
       )
       WHERE v.decision IS ${done ? 'NOT NULL' : 'NULL'}
       ORDER BY c.id ${done ? 'DESC' : 'ASC'}`
    ));
  } catch (err) {
    next(err);
  }
});

router.get('/reviews/:id', async (req, res, next) => {
  try {
    const row = await findReview(req.params.id);
    if (!row) return notFound(res);
    let mistakes = [];
    try { mistakes = JSON.parse(row.mistakes || '[]'); } catch { mistakes = []; }
    const history = await db.all(
      `SELECT v.*, u.name AS guru_name FROM expert_validations v
       LEFT JOIN users u ON u.id = v.guru_id WHERE v.correction_id = $1 ORDER BY v.id DESC`,
      [req.params.id]
    );
    const { image_path, image_data, ...data } = row;
    res.json({ ...data, mistakes, history });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews/:id/image', async (req, res, next) => {
  try {
    const row = await findReview(req.params.id);
    if (!row) return notFound(res);
    res.set('Cache-Control', 'private, max-age=0');
    if (row.image_data) return res.type(path.extname(row.image_path)).send(row.image_data);
    // Foto lama masih dibaca dari folder server
    const file = path.join(uploadDir, path.basename(row.image_path));
    if (!fs.existsSync(file)) return res.status(404).json({ message: 'Foto tidak ditemukan' });
    res.sendFile(file, { headers: { 'Cache-Control': 'private, max-age=0' } });
  } catch (err) {
    next(err);
  }
});

router.post('/reviews/:id', auth.requireRole('guru'), async (req, res, next) => {
  try {
    const body = req.body || {};
    if (!DECISIONS.includes(body.decision)) return res.status(400).json({ message: 'Keputusan wajib dipilih' });
    const scores = SCORES.map((k) => body[k]);
    if (!scores.every((n) => Number.isInteger(n) && n >= 1 && n <= 4))
      return res.status(400).json({ message: 'Ketiga skor wajib diisi dengan angka 1-4' });
    const [finalText, missed, notes] = ['final_text', 'missed', 'notes'].map(
      (k) => (typeof body[k] === 'string' ? body[k].trim().slice(0, 5000) : '') || null
    );
    const finalScore = body.final_score;
    if (!Number.isInteger(finalScore) || finalScore < 0 || finalScore > 100)
      return res.status(400).json({ message: 'Nilai akhir wajib diisi dengan angka 0-100' });
    if (body.decision !== 'disetujui' && !finalText)
      return res.status(400).json({ message: 'Isi koreksi yang seharusnya' });
    const review = await findReview(req.params.id);
    if (!review) return notFound(res);
    if (body.decision === 'disetujui' && finalScore !== review.score)
      return res.status(400).json({ message: 'Nilai diubah: pilih "Disetujui dengan revisi" atau "Ditolak"' });
    const created = await db.get(
      `INSERT INTO expert_validations
         (correction_id, guru_id, decision, skor_baca, skor_koreksi, skor_penjelasan, final_text, missed, notes, final_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [req.params.id, req.user.id, body.decision, ...scores, finalText, missed, notes, finalScore]
    );
    res.status(201).json({ id: created.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;