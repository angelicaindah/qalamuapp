const jwt = require('jsonwebtoken');
const db = require('../db');

// Memverifikasi token, lalu memastikan akunnya masih ada. Peran selalu dibaca dari database
// sehingga akun yang dihapus atau diturunkan perannya langsung kehilangan akses.
// Bentuk: auth (header Authorization) atau auth.media(videoId) untuk tautan <video src> bertoken singkat.
async function authenticate(req, res, next, mediaVideoId) {
  const header = req.headers.authorization || '';
  let token = header.startsWith('Bearer ') ? header.slice(7) : null;
  let fromQuery = false;
  if (!token && mediaVideoId !== undefined && typeof req.query.t === 'string') {
    token = req.query.t;
    fromQuery = true;
  }
  if (!token) return res.status(401).json({ message: 'Token tidak ditemukan' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    // Token tautan video hanya sah untuk satu video dan tidak boleh dipakai untuk endpoint lain
    if (fromQuery) {
      if (payload.typ !== 'media' || String(payload.vid) !== String(mediaVideoId))
        return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
    } else if (payload.typ) {
      return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
    }
    const user = await db.get('SELECT id, email, role FROM users WHERE id = $1', [payload.id]);
    if (!user) return res.status(401).json({ message: 'Akun tidak ditemukan. Silakan masuk kembali.' });
    req.user = user;
    next();
  } catch (err) {
    if (err && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' || err.name === 'NotBeforeError'))
      return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
    next(err);
  }
}

const auth = (req, res, next) => authenticate(req, res, next);
auth.media = (req, res, next) => authenticate(req, res, next, req.params.id);

// Membatasi akses berdasarkan peran, mis. requireRole('guru', 'admin')
auth.requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({
        message: roles.length === 1 && roles[0] === 'admin' ? 'Akses khusus admin' : 'Akses khusus guru atau admin',
      });

// Parameter :id wajib bilangan bulat positif yang muat di kolom INTEGER (selain itu 404, bukan 500)
auth.validId = (req, res, next, val) =>
  /^\d{1,9}$/.test(val) ? next() : res.status(404).json({ message: 'Data tidak ditemukan' });

module.exports = auth;
