const express = require('express');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../db');
const auth = require('../middleware/auth');
const { videoDir, removeFile } = require('../uploads');

const router = express.Router();
router.param('id', auth.validId);

const MAX_MB = 50; // batas unggah video dari perangkat
const MAX_LINK_SECONDS = 10 * 60; // batas durasi video YouTube (10 menit)
const EXT = { 'video/mp4': 'mp4' };

// Mengambil ID video dari berbagai bentuk tautan YouTube; null bila bukan tautan YouTube
function youtubeId(link) {
  let u;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (['youtube.com', 'youtube-nocookie.com'].includes(host)) {
    if (u.pathname === '/watch') id = u.searchParams.get('v');
    else {
      const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
      if (m) id = m[2];
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

// Bila YOUTUBE_API_KEY diisi, durasi diperiksa langsung ke YouTube (tidak bisa dipalsukan dari browser)
async function youtubeDuration(id) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return null; // tanpa kunci: durasi dibaca browser guru (bisa dipalsukan)
  try {
    const r = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${id}&key=${encodeURIComponent(key)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!r.ok) return { unavailable: true };
    const data = await r.json();
    const item = data.items && data.items[0];
    if (!item) return { missing: true };
    const m = String(item.contentDetails.duration).match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    if (!m) return { unavailable: true };
    const [, d = 0, h = 0, mi = 0, se = 0] = m;
    return { seconds: Number(d) * 86400 + Number(h) * 3600 + Number(mi) * 60 + Number(se) };
  } catch {
    return { unavailable: true };
  }
}

// Isi berkas harus benar-benar MP4 (kotak 'ftyp' di awal berkas)
function looksLikeMp4(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    return buf.toString('latin1', 4, 8) === 'ftyp';
  } catch {
    return false;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

const manage = auth.requireRole('guru', 'admin');

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, videoDir),
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.${EXT[file.mimetype] || 'mp4'}`),
  }),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype]
      ? cb(null, true)
      : cb(Object.assign(new Error('Video harus berformat MP4'), { expose: true })),
});

const present = (r) => ({
  id: r.id,
  title: r.title,
  kind: r.file_path ? 'file' : 'link',
  video_url: r.file_path ? `/api/videos/${r.id}/file` : null,
  link_url: r.link_url || null,
  youtube_id: r.link_url ? youtubeId(r.link_url) : null,
  duration_seconds: r.duration_seconds ?? null,
  created_at: r.created_at,
});

router.get('/', auth, async (req, res, next) => {
  try {
    // Video terbaru diunggah tampil paling atas
    const rows = await db.all(
      'SELECT id, title, file_path, link_url, duration_seconds, created_at FROM videos ORDER BY created_at DESC, id DESC'
    );
    res.json(rows.map(present));
  } catch (err) {
    next(err);
  }
});

router.post('/', auth, manage, upload.single('video'), async (req, res, next) => {
  const tmp = req.file ? req.file.path : null;
  const fail = (code, message) => {
    removeFile(tmp);
    return res.status(code).json({ message });
  };

  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const link = typeof req.body.link === 'string' ? req.body.link.trim() : '';
    if (!title) return fail(400, 'Judul video wajib diisi');
    if (title.length > 120) return fail(400, 'Judul video maksimal 120 karakter');
    if (req.file && link) return fail(400, 'Pilih salah satu: video dari galeri atau tautan video');
    if (!req.file && !link) return fail(400, 'Pilih video dari galeri atau tempel tautan video');

    if (req.file && !looksLikeMp4(req.file.path)) return fail(400, 'Berkas yang diunggah bukan video MP4 yang valid');

    let duration = null;
    if (link) {
      const id = link.length <= 500 ? youtubeId(link) : null;
      if (!id) return fail(400, 'Tautan harus berupa tautan video YouTube yang valid');

      const checked = await youtubeDuration(id);
      if (checked && checked.missing) return fail(400, 'Video YouTube tidak ditemukan atau bersifat privat');
      // Bila kunci API diisi tetapi YouTube tidak bisa dihubungi, jangan percaya durasi kiriman browser
      if (checked && checked.unavailable)
        return fail(503, 'Durasi video YouTube belum dapat diperiksa saat ini. Coba lagi sebentar lagi.');
      if (checked && checked.seconds !== undefined) {
        duration = checked.seconds;
        if (duration === 0) return fail(400, 'Siaran langsung atau video premiere belum didukung');
      } else {
        // Tanpa YOUTUBE_API_KEY, durasi dibaca browser guru lewat pemutar YouTube lalu dikirim sebagai `duration`
        const sent = Number(req.body.duration);
        if (!Number.isFinite(sent) || sent <= 0)
          return fail(400, 'Durasi video YouTube tidak dapat dibaca. Pastikan tautan benar dan videonya dapat diputar.');
        duration = Math.round(sent);
        if (duration > 86400) return fail(400, 'Durasi video tidak valid');
      }
      if (duration > MAX_LINK_SECONDS) return fail(400, 'Durasi video YouTube maksimal 10 menit');
    }

    const row = await db.get(
      'INSERT INTO videos (title, file_path, link_url, mime, created_by, duration_seconds) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, title, file_path, link_url, duration_seconds, created_at',
      [title, req.file ? req.file.filename : null, link || null, req.file ? req.file.mimetype : null, req.user.id, duration]
    );
    res.status(201).json(present(row));
  } catch (err) {
    removeFile(tmp);
    next(err);
  }
});

// Token singkat (10 menit) yang hanya berlaku untuk memutar SATU video lewat <video src>.
// Dengan begitu token login (7 hari) tidak pernah ikut tertulis di URL, log server, atau riwayat browser.
router.post('/:id/play-token', auth, async (req, res, next) => {
  try {
    const r = await db.get('SELECT id FROM videos WHERE id = $1 AND file_path IS NOT NULL', [req.params.id]);
    if (!r) return res.status(404).json({ message: 'Video tidak ditemukan' });
    const token = jwt.sign({ typ: 'media', vid: r.id, id: req.user.id }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '10m',
    });
    res.json({ token });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/file', auth.media, async (req, res, next) => {
  try {
    const r = await db.get('SELECT file_path, mime FROM videos WHERE id = $1', [req.params.id]);
    if (!r || !r.file_path) return res.status(404).json({ message: 'Video tidak ditemukan' });
    const file = path.join(videoDir, path.basename(r.file_path));
    if (!fs.existsSync(file)) return res.status(404).json({ message: 'File video tidak ditemukan' });
    res.type(r.mime || 'video/mp4');
    res.sendFile(file, { headers: { 'Cache-Control': 'private, max-age=0' } });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', auth, manage, async (req, res, next) => {
  try {
    const r = await db.get('SELECT file_path FROM videos WHERE id = $1', [req.params.id]);
    if (!r) return res.status(404).json({ message: 'Video tidak ditemukan' });
    await db.query('DELETE FROM videos WHERE id = $1', [req.params.id]);
    if (r.file_path) removeFile(path.join(videoDir, path.basename(r.file_path)));
    res.json({ message: 'Video dihapus' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
