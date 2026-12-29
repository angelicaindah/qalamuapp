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

// Pengetahuan AI tentang aplikasi. Perbarui bagian ini bila ada fitur atau alur baru.
const INFO = {
  umum: `QalaMu adalah aplikasi koreksi tulisan Bahasa Arab berbasis AI.
Menu untuk semua pengguna:
- Beranda: ringkasan dan akses cepat.
- Koreksi Tulisan: tekan "Unggah Foto" atau "Pindai Kamera". Foto JPG, PNG, atau WEBP. Tulisan harus memenuhi bingkai dengan cahaya cukup.
- Riwayat: daftar koreksi dan kuis, bisa diurutkan, disaring, dan dilihat detailnya.
- Materi: bab pelajaran dan kuis. Nilai kuis tersimpan di Riwayat.
- Kelas Video: menonton video pembelajaran.
- AI Advisor: tanya jawab seputar aplikasi.
- API Key Gemini: menghubungkan API key Gemini milik akun sendiri (isi key lalu klik Connect) dan melihat grafik pemakaian. Jangan minta pengguna menuliskan API key di obrolan ini.
- Profil & Laporan: skor rata-rata, laporan per kategori, dan tombol Keluar. Nama pengguna dan jenis kelamin tidak bisa diisi.
Kategori kesalahan: Harakat, Bentuk Huruf, Sambung Huruf, Ejaan.`,
  siswa: `Alur siswa: setelah foto dikirim, AI memeriksa lalu guru memvalidasi. Siswa TIDAK langsung melihat skor atau kesalahan.
- Nilai Akhir: nilai dan catatan guru muncul di sini (juga di Riwayat) setelah divalidasi.
- Bila guru menyetujui, rincian koreksi AI ikut tampil. Bila guru merevisi atau menolak, yang tampil hanya nilai dan koreksi dari guru.
- Koreksi yang belum divalidasi bisa dihapus; yang sudah divalidasi tidak bisa.
- Laporan per kategori hanya dihitung dari koreksi yang disetujui guru.`,
  staf: `Untuk akun guru dan admin, hasil koreksi tulisan sendiri (skor, teks terbaca, teks terkoreksi, daftar kesalahan) langsung tampil dan tidak melalui validasi.
- Pantau Siswa: daftar siswa, skor rata-rata, dan 20 koreksi terbaru tiap siswa.
- Guru dan admin dapat mengelola video di Kelas Video.`,
  guru: `- Validasi Koreksi (khusus guru): buka tulisan siswa yang menunggu, beri tiga skor penilaian terhadap AI (1-4), pilih Disetujui, Disetujui dengan revisi, atau Ditolak, isi nilai akhir 0-100, lalu Simpan. Koreksi seharusnya wajib diisi bila direvisi atau ditolak.`,
  admin: `- Rekap Validasi (khusus admin): ringkasan penilaian guru dan Unduh CSV.
- Kelola Akun (khusus admin): mengubah peran atau menghapus akun.`,
};

function buildSystem(role) {
  const extra = role === 'admin' ? [INFO.staf, INFO.admin] : role === 'guru' ? [INFO.staf, INFO.guru] : [INFO.siswa];
  return `Kamu adalah AI Advisor aplikasi QalaMu. Peran pengguna: ${role}.
Jawab singkat, ramah, dalam Bahasa Indonesia (atau bahasa yang dipakai pengguna), tanpa format markdown.
Hanya jawab pertanyaan tentang aplikasi QalaMu dan belajar menulis Bahasa Arab. Tolak topik lain dengan sopan.
Jangan mengarang fitur. Bila tidak tahu, katakan tidak tahu.
Jangan membahas kode pendaftaran, alamat halaman khusus, isi server, atau fitur untuk peran lain.

${INFO.umum}
${extra.join('\n')}`;
}

// Jawaban sederhana bila API key belum diisi
function mockReply(q, role) {
  const t = q.toLowerCase();
  const siswa = role === 'siswa';
  const found = [
    [/api|key|gemini/, 'Buka menu API Key Gemini, masukkan key Anda, lalu klik Connect.'],
    role === 'guru' && [/validasi|menilai/, 'Buka menu Validasi Koreksi, pilih tulisan siswa, beri penilaian, lalu Simpan.'],
    role === 'admin' && [/rekap|csv/, 'Buka menu Rekap Validasi untuk melihat ringkasan dan mengunduh CSV.'],
    siswa && [/nilai|hasil|validasi/, 'Nilai muncul di menu Nilai Akhir setelah diperiksa guru.'],
    [/riwayat|detail|salah/, siswa ? 'Buka menu Riwayat. Rincian muncul setelah koreksi divalidasi guru.' : 'Buka menu Riwayat, lalu klik hasil koreksi untuk melihat rinciannya.'],
    [/kuis|materi/, 'Buka menu Materi, pilih bab, lalu kerjakan kuisnya. Nilainya tersimpan di Riwayat.'],
    [/video/, 'Video pembelajaran ada di menu Kelas Video.'],
    [/koreksi|foto|scan|pindai/, 'Buka menu Koreksi Tulisan, lalu pilih Unggah Foto atau Pindai Kamera.'],
    [/profil|keluar|logout|laporan/, 'Buka menu Profil & Laporan.'],
  ].filter(Boolean).find(([re]) => re.test(t));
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
  if (!apiKey) return res.json({ reply: mockReply(last.content, req.user.role) });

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