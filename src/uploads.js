// Lokasi penyimpanan berkas; dipakai bersama oleh koreksi, video, dan penghapusan akun
const fs = require('fs');
const path = require('path');

const uploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', 'uploads');
const videoDir = path.join(uploadDir, 'videos');
fs.mkdirSync(videoDir, { recursive: true });

// Menghapus berkas tanpa melempar error bila sudah tidak ada
const removeFile = (p) => {
  if (p) fs.unlink(p, () => {});
};

module.exports = { uploadDir, videoDir, removeFile };
