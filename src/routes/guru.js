const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { uploadDir, removeFile } = require('../uploads');
const { rateLimit } = require('express-rate-limit');
const db = require('../db');
const auth = require('../middleware/auth');
const { analyzeHandwriting } = require('../services/correction');

const router = express.Router();
router.use(auth);
router.param('id', auth.validId);

function present({ image_data, ...r }) {
  let mistakes = [];
  try {
    mistakes = r.mistakes ? JSON.parse(r.mistakes) : [];
  } catch {
    mistakes = [];
  }
  let validation = r.validation ?? null;
  if (typeof validation === 'string') {
    try {
      validation = JSON.parse(validation);
    } catch {
      validation = null;
    }
  }
  return { ...r, mistakes, validation, image_url: `/api/corrections/${r.id}/image` };
}

// Siswa tidak boleh melihat hasil AI sebelum divalidasi guru. Bila guru merevisi/menolak,
// hasil AI tetap disembunyikan dan yang tampil hanya koreksi dari guru.
function forRole(row, role) {
  const data = present(row);
  if (role !== 'siswa') return data;
  const v = data.validation;
  const out = { id: data.id, created_at: data.created_at, image_url: data.image_url, validation: v, score: null, mistakes: [] };
  if (!v) return out;
  const approved = v.decision === 'disetujui';
  out.score = v.final_score ?? (approved ? data.score : null);
  if (!approved) return out;
  const { recognized_text, corrected_text, feedback, total_words, correct_words, mistakes } = data;
  return { ...out, recognized_text, corrected_text, feedback, total_words, correct_words, mistakes };
}

// Penilaian guru terbaru untuk sebuah koreksi (null bila belum divalidasi)
const VALIDATION = `(SELECT json_build_object('decision', v.decision, 'final_text', v.final_text, 'missed', v.missed,
    'notes', v.notes, 'final_score', v.final_score, 'created_at', v.created_at, 'guru_name', u.name)
  FROM expert_validations v LEFT JOIN users u ON u.id = v.guru_id
  WHERE v.correction_id = corrections.id ORDER BY v.id DESC LIMIT 1) AS validation`;

// Jenis gambar ditentukan dari isi berkas (bukan dari klaim browser) agar sesuai dengan yang dikirim ke AI
function sniffImage(buf) {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { mime: 'image/png', ext: 'png' };
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpeg' };
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP')
    return { mime: 'image/webp', ext: 'webp' };
  return null;
}

const correctionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user.id),
  handler: (req, res) =>
    res.status(429).json({ message: 'Terlalu banyak permintaan koreksi. Coba lagi beberapa menit lagi.' }),
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error('Hanya JPG, PNG, atau WEBP'), { expose: true })),
});

router.post('/', correctionLimiter, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Foto tulisan wajib diunggah (field: image)' });

  const img = sniffImage(req.file.buffer);
  if (!img) return res.status(400).json({ message: 'Berkas bukan gambar JPG, PNG, atau WEBP yang valid' });

  let filename;
  try {
    const result = await analyzeHandwriting(req.file.buffer, img.mime, { userId: req.user.id });

    filename = `${crypto.randomUUID()}.${img.ext}`;
    await fs.promises.writeFile(path.join(uploadDir, filename), req.file.buffer);

    const created = await db.get(
      `INSERT INTO corrections
         (user_id, image_path, recognized_text, corrected_text, feedback, score, total_words, correct_words, mistakes, ai_model, image_data)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [
        req.user.id, filename, result.recognized_text, result.corrected_text, result.feedback, result.score,
        result.total_words, result.correct_words, JSON.stringify(result.mistakes), result.ai_model,
        req.file.buffer,
      ]
    );

    const sent = { id: created.id, image_url: `/api/corrections/${created.id}/image` };
    res.status(201).json(req.user.role === 'siswa' ? { ...sent, pending: true } : { ...sent, ...result });
  } catch (err) {
    console.error('Gagal memproses koreksi:', err);
    // Bila penyimpanan ke database gagal, foto di disk dibersihkan
    if (filename) removeFile(path.join(uploadDir, filename));
    const status = err.httpStatus || 500;
    res.status(status).json({ message: err.expose ? err.message : 'Gagal memproses koreksi tulisan' });
  }
});

router.get('/', async (req, res, next) => {
  try {
    const rows = (
      await db.all(
        `SELECT id, image_path, recognized_text, corrected_text, feedback, score,
                total_words, correct_words, mistakes, created_at, ${VALIDATION}
         FROM corrections WHERE user_id = $1 ORDER BY id DESC`,
        [req.user.id]
      )
    ).map((r) => forRole(r, req.user.role));
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/image', async (req, res, next) => {
  try {
    const r = await db.get(
      'SELECT image_path, image_data FROM corrections WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!r) return res.status(404).json({ message: 'Data tidak ditemukan' });
    res.set('Cache-Control', 'private, max-age=0');
    if (r.image_data) return res.type(path.extname(r.image_path)).send(r.image_data);
    // Foto lama masih dibaca dari folder server
    const file = path.join(uploadDir, path.basename(r.image_path));
    if (!fs.existsSync(file)) return res.status(404).json({ message: 'Foto tidak ditemukan' });
    res.sendFile(file, { headers: { 'Cache-Control': 'private, max-age=0' } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const r = await db.get(
      `SELECT *, ${VALIDATION} FROM corrections WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (!r) return res.status(404).json({ message: 'Data tidak ditemukan' });
    res.json(forRole(r, req.user.role));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const row = await db.get(
      'SELECT image_path FROM corrections WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (row && (await db.get('SELECT 1 FROM expert_validations WHERE correction_id = $1', [req.params.id])))
      return res.status(409).json({ message: 'Koreksi yang sudah divalidasi guru tidak bisa dihapus' });
    const del = await db.query(
      'DELETE FROM corrections WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!row || !del.rowCount) return res.status(404).json({ message: 'Data tidak ditemukan' });
    removeFile(path.join(uploadDir, path.basename(row.image_path)));
    res.json({ message: 'Riwayat dihapus' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;