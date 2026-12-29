// AI Advisor: chatbot tanya jawab seputar penggunaan aplikasi QalaMu
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user.id),
  handler: (req, res) => res.status(429).json({ message: 'Terlalu banyak pertanyaan. Coba lagi beberapa menit lagi.' }),
});

// Pengetahuan AI tentang aplikasi. Perbarui bagian ini bila ada fitur baru.
const INFO = {
  umum: `QalaMu adalah aplikasi koreksi tulisan Bahasa Arab berbasis AI.
Menu:
- Beranda: halaman ringkasan.
- Koreksi Tulisan: tekan "Unggah Foto" atau "Pindai Kamera". Hasilnya berupa skor, teks terbaca, teks yang dikoreksi, dan daftar kesalahan (Harakat, Bentuk Huruf, Sambung Huruf, Ejaan). Foto JPG, PNG, atau WEBP. Tulisan harus memenuhi bingkai dengan cahaya cukup.
- Nilai Akhir (khusus siswa): hasil unggahan diperiksa guru dulu; nilai dan catatan muncul setelah divalidasi.
- Riwayat: daftar hasil koreksi dan kuis, bisa diurutkan, disaring, dan dihapus. Klik riwayat koreksi atau "Lihat detail" untuk melihat letak kesalahan.
- Materi: bab pelajaran dan kuis. Nilai kuis tersimpan di Riwayat.
- Kelas Video: menonton video pembelajaran.
- Profil & Laporan: data diri, laporan peningkatan, dan keluar dari akun.
- AI Advisor: tanya jawab seputar aplikasi.`,
  guru: `Menu khusus guru: Pantau Siswa, untuk melihat daftar siswa, skor rata-rata, dan 20 koreksi terbaru tiap siswa. Guru juga dapat mengelola video di Kelas Video.`,
  admin: `Menu khusus admin: Pantau Siswa, serta Kelola Akun untuk mengubah peran atau menghapus akun.`,
};

function buildSystem(role) {
  const extra = role === 'admin' ? `${INFO.guru}\n${INFO.admin}` : role === 'guru' ? INFO.guru : '';
  return `Kamu adalah AI Advisor aplikasi QalaMu. Peran pengguna: ${role}.
Jawab singkat, ramah, dalam Bahasa Indonesia (atau bahasa yang dipakai pengguna), tanpa format markdown.
Hanya jawab pertanyaan tentang aplikasi QalaMu dan belajar menulis Bahasa Arab. Tolak topik lain dengan sopan.
Jangan mengarang fitur. Bila tidak tahu, katakan tidak tahu.
Jangan membahas kode pendaftaran, alamat halaman khusus, isi server, atau fitur untuk peran lain.

${INFO.umum}
${extra}`;
}

// Jawaban sederhana bila API key belum diisi
function mockReply(q) {
  const t = q.toLowerCase();
  const found = [
    [/riwayat|detail|salah/, 'Buka menu Riwayat, lalu klik hasil koreksi untuk melihat letak kesalahan dan penjelasannya.'],
    [/kuis|materi/, 'Buka menu Materi, pilih bab, lalu kerjakan kuisnya. Nilainya tersimpan di Riwayat.'],
    [/video/, 'Video pembelajaran ada di menu Kelas Video.'],
    [/koreksi|foto|scan|pindai/, 'Buka menu Koreksi Tulisan, lalu pilih Unggah Foto atau Pindai Kamera.'],
    [/profil|keluar|logout|laporan/, 'Buka menu Profil & Laporan.'],
  ].find(([re]) => re.test(t));
  return `(Mode contoh) ${found ? found[1] : 'Saya bisa membantu soal Koreksi Tulisan, Riwayat, Materi, Kelas Video, dan Profil.'}`;
}

router.post('/', limiter, async (req, res) => {
  const list = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const history = list
    .slice(-9)
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  while (history.length && history[0].role !== 'user') history.shift();

  const last = history[history.length - 1];
  if (!last || last.role !== 'user') return res.status(400).json({ message: 'Pertanyaan wajib diisi' });

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return res.json({ reply: mockReply(last.content) });

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openrouter/free',
        messages: [{ role: 'system', content: buildSystem(req.user.role) }, ...history],
      }),
      signal: AbortSignal.timeout(45000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(`OpenRouter ${response.status}: ${data.error?.message}`);
    const reply = (data.choices?.[0]?.message?.content || '').trim();
    if (!reply) throw new Error('Jawaban AI kosong');
    res.json({ reply });
  } catch (err) {
    console.error(err.message);
    res.status(502).json({ message: 'AI Advisor sedang tidak bisa dihubungi. Coba lagi nanti.' });
  }
});

module.exports = router;