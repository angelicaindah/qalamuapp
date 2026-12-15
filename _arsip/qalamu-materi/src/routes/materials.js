const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const uploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', '..', 'uploads');
const materialDir = path.join(uploadDir, 'materials');
fs.mkdirSync(materialDir, { recursive: true });

const MAX_MB = Number(process.env.MATERI_MAX_MB) || 20;
const LIMIT = { title: 120, description: 300, content: 20000 };
const NOT_FOUND = { message: 'Materi tidak ditemukan' };

const removeFile = (name) => name && fs.unlink(path.join(materialDir, path.basename(name)), () => {});

// Isi berkas harus benar-benar PDF (tipe dari browser bisa dipalsukan)
function looksLikePdf(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(5);
    fs.readSync(fd, buf, 0, 5, 0);
    return buf.toString('latin1') === '%PDF-';
  } catch {
    return false;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

// multer membaca nama berkas sebagai latin1; kembalikan ke UTF-8 supaya nama Arab/Indonesia utuh
function cleanFileName(original) {
  let name = Buffer.from(String(original || ''), 'latin1').toString('utf8');
  name = path.basename(name.replace(/\\/g, '/')).replace(/[\u0000-\u001f\u007f"<>:|?*]/g, '').trim();
  if (!name) name = 'materi.pdf';
  if (!/\.pdf$/i.test(name)) name += '.pdf';
  return name.length > 150 ? name.slice(-150) : name;
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, materialDir),
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.pdf`),
  }),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    file.mimetype === 'application/pdf' || /\.pdf$/i.test(file.originalname)
      ? cb(null, true)
      : cb(Object.assign(new Error('Lampiran harus berupa file PDF'), { expose: true })),
});

router.param('id', (req, res, next, id) =>
  /^\d{1,9}$/.test(id) ? next() : res.status(404).json(NOT_FOUND)
);

// Memuat peran pengguna dari database (token saja tidak cukup; akun bisa sudah dihapus)
router.use(async (req, res, next) => {
  try {
    const u = await db.get('SELECT role FROM users WHERE id = $1', [req.user.id]);
    if (!u) return res.status(401).json({ message: 'Akun tidak ditemukan' });
    req.role = u.role;
    next();
  } catch (err) {
    next(err);
  }
});

function guruOrAdmin(req, res, next) {
  if (!['guru', 'admin'].includes(req.role))
    return res.status(403).json({ message: 'Hanya guru atau admin yang bisa mengelola materi' });
  next();
}

// Guru hanya boleh mengubah/menghapus materinya sendiri; admin boleh semuanya
const canManage = (req, row) =>
  req.role === 'admin' || (req.role === 'guru' && row.created_by === req.user.id);

const SELECT = `SELECT m.id, m.title, m.description, m.content, m.file_path, m.file_name, m.file_size,
                       m.created_by, m.created_at, m.updated_at, u.name AS author
                FROM materials m LEFT JOIN users u ON u.id = m.created_by`;

function present(req, r, full) {
  const text = r.content || '';
  const out = {
    id: r.id,
    title: r.title,
    description: r.description || '',
    excerpt: text.slice(0, 160),
    has_text: text.length > 0,
    has_file: !!r.file_path,
    file_name: r.file_name || null,
    file_size: r.file_size || null,
    file_url: r.file_path ? `/api/materials/${r.id}/file` : null,
    author: r.author || null,
    can_manage: canManage(req, r),
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
  if (full) out.content = text;
  return out;
}

function readFields(body) {
  const str = (v) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '');
  return { title: str(body.title), description: str(body.description), content: str(body.content) };
}

function validate({ title, description, content }, hasFile) {
  if (!title) return 'Judul materi wajib diisi';
  if (title.length > LIMIT.title) return `Judul materi maksimal ${LIMIT.title} karakter`;
  if (description.length > LIMIT.description) return `Deskripsi maksimal ${LIMIT.description} karakter`;
  if (content.length > LIMIT.content) return `Isi materi maksimal ${LIMIT.content} karakter`;
  if (!content && !hasFile) return 'Isi materi dengan tulisan, lampiran PDF, atau keduanya';
  return null;
}

// Memuat materi untuk PUT/DELETE dan memeriksa hak akses SEBELUM berkas diunggah
async function loadOwned(req, res, next) {
  try {
    const row = await db.get(`${SELECT} WHERE m.id = $1`, [req.params.id]);
    if (!row) return res.status(404).json(NOT_FOUND);
    if (!canManage(req, row))
      return res.status(403).json({ message: 'Kamu hanya bisa mengubah atau menghapus materimu sendiri' });
    req.material = row;
    next();
  } catch (err) {
    next(err);
  }
}

router.get('/', async (req, res, next) => {
  try {
    const rows = await db.all(`${SELECT} ORDER BY m.id DESC`);
    res.json(rows.map((r) => present(req, r, false)));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const row = await db.get(`${SELECT} WHERE m.id = $1`, [req.params.id]);
    if (!row) return res.status(404).json(NOT_FOUND);
    res.json(present(req, row, true));
  } catch (err) {
    next(err);
  }
});

router.get('/:id/file', async (req, res, next) => {
  try {
    const r = await db.get('SELECT file_path, file_name FROM materials WHERE id = $1', [req.params.id]);
    if (!r || !r.file_path) return res.status(404).json({ message: 'Lampiran PDF tidak ditemukan' });
    const file = path.join(materialDir, path.basename(r.file_path));
    if (!fs.existsSync(file)) return res.status(404).json({ message: 'File PDF tidak ditemukan di server' });
    const encoded = encodeURIComponent(r.file_name || 'materi.pdf').replace(
      /['()*]/g,
      (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()
    );
    const mode = req.query.download === '1' ? 'attachment' : 'inline';
    res.sendFile(file, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${mode}; filename="materi.pdf"; filename*=UTF-8''${encoded}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=0',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', guruOrAdmin, upload.single('file'), async (req, res, next) => {
  const saved = req.file ? req.file.filename : null;
  const fail = (code, message) => {
    removeFile(saved);
    return res.status(code).json({ message });
  };
  try {
    const f = readFields(req.body);
    const problem = validate(f, !!req.file);
    if (problem) return fail(400, problem);
    if (req.file && !looksLikePdf(req.file.path)) return fail(400, 'Berkas yang diunggah bukan PDF yang valid');

    const created = await db.get(
      `INSERT INTO materials (title, description, content, file_path, file_name, file_size, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [
        f.title,
        f.description || null,
        f.content || null,
        saved,
        req.file ? cleanFileName(req.file.originalname) : null,
        req.file ? req.file.size : null,
        req.user.id,
      ]
    );
    const row = await db.get(`${SELECT} WHERE m.id = $1`, [created.id]);
    res.status(201).json(present(req, row, true));
  } catch (err) {
    removeFile(saved);
    next(err);
  }
});

router.put('/:id', guruOrAdmin, loadOwned, upload.single('file'), async (req, res, next) => {
  const saved = req.file ? req.file.filename : null;
  const old = req.material;
  const fail = (code, message) => {
    removeFile(saved);
    return res.status(code).json({ message });
  };
  try {
    const f = readFields(req.body);
    const problem = validate(f, !!req.file || !!old.file_path);
    if (problem) return fail(400, problem);
    if (req.file && !looksLikePdf(req.file.path)) return fail(400, 'Berkas yang diunggah bukan PDF yang valid');

    if (req.file) {
      await db.query(
        `UPDATE materials SET title=$1, description=$2, content=$3, file_path=$4, file_name=$5, file_size=$6,
                updated_at=CURRENT_TIMESTAMP WHERE id=$7`,
        [f.title, f.description || null, f.content || null, saved, cleanFileName(req.file.originalname), req.file.size, old.id]
      );
      removeFile(old.file_path);
    } else {
      await db.query(
        'UPDATE materials SET title=$1, description=$2, content=$3, updated_at=CURRENT_TIMESTAMP WHERE id=$4',
        [f.title, f.description || null, f.content || null, old.id]
      );
    }
    const row = await db.get(`${SELECT} WHERE m.id = $1`, [old.id]);
    res.json(present(req, row, true));
  } catch (err) {
    removeFile(saved);
    next(err);
  }
});

router.delete('/:id', guruOrAdmin, loadOwned, async (req, res, next) => {
  try {
    await db.query('DELETE FROM materials WHERE id = $1', [req.material.id]);
    removeFile(req.material.file_path);
    res.json({ message: 'Materi dihapus' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
