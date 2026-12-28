require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi. Salin .env.example menjadi .env');
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  if (process.env.NODE_ENV === 'production') {
    console.error('JWT_SECRET terlalu pendek (minimal 32 karakter) untuk NODE_ENV=production.');
    process.exit(1);
  }
  console.warn('PERINGATAN: JWT_SECRET kurang dari 32 karakter. Gunakan string acak panjang sebelum dipublikasikan.');
}

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Di belakang proxy hosting, isi TRUST_PROXY=1 (jumlah proxy) agar alamat IP pengguna terbaca benar
// oleh pembatas login. Dibiarkan kosong, perilakunya sama seperti sebelumnya.
if (process.env.TRUST_PROXY) {
  const v = process.env.TRUST_PROXY;
  app.set('trust proxy', /^\d+$/.test(v) ? Number(v) : v);
}
app.use(cors());
app.use(express.json());
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(fs.existsSync(clientDist) ? clientDist : path.join(__dirname, '..', 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/profile'));
app.use('/api/reminder', require('./routes/reminder'));
app.use('/api/corrections', require('./routes/corrections'));
app.use('/api/report', require('./routes/report'));
app.use('/api/videos', require('./routes/videos'));
app.use('/api/lessons', require('./routes/lessons'));
app.use('/api/guru', require('./routes/guru'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/gemini', require('./routes/gemini'));
app.use('/api/gemini-keys', require('./routes/geminiKeys'));
app.use('/api/advisor', require('./routes/advisor'));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  const idx = path.join(clientDist, 'index.html');
  if (fs.existsSync(idx)) return res.sendFile(idx);
  next();
});

// Alamat /api yang tidak ada menjawab 404
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));

// Pesan error internal tidak dikirim ke pengguna; hanya error yang memang ditandai aman (expose)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed')
    return res.status(400).json({ message: 'Format JSON tidak valid' });
  if (err.type === 'entity.too.large')
    return res.status(413).json({ message: 'Data terlalu besar' });
  if (err.name === 'MulterError')
    return res.status(400).json({
      message:
        err.code === 'LIMIT_FILE_SIZE'
          ? req.originalUrl.startsWith('/api/videos')
            ? 'Ukuran video maksimal 50 MB'
            : 'Ukuran foto maksimal 5 MB'
          : 'Gagal mengunggah file',
    });
  if (err.code === '23505') return res.status(409).json({ message: 'Data sudah ada (duplikat)' });
  if (err.expose) return res.status(err.httpStatus || 400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server' });
});

const { initDb, pool } = require('./db');
const port = process.env.PORT || 3000;
initDb()
  .then(() => {
    const server = app.listen(port, () => console.log(`QalaMu API berjalan di http://localhost:${port}`));
    // Berhenti dengan rapi saat dimatikan (pm2/Docker/Ctrl+C): selesaikan permintaan lalu tutup koneksi database
    const shutdown = () => {
      server.close(() => pool.end().finally(() => process.exit(0)));
      setTimeout(() => process.exit(0), 10000).unref();
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch((err) => { console.error('Gagal koneksi database PostgreSQL:', err); process.exit(1); });

process.on('unhandledRejection', (err) => console.error('Promise tidak tertangani:', err));