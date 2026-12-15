# Daftar Perubahan

**File baru**
- `src/data/lessons.js` — materi 6 bab + 10 soal kuis per bab
- `src/routes/lessons.js` — API materi, penilaian kuis, riwayat nilai
- `client/src/pages/Materi.jsx` — halaman Materi + Kuis (siswa & guru)

**File yang diubah**
- `src/routes/videos.js` — YouTube maks. 10 menit, unggah hanya MP4 maks. 50 MB, urut terbaru
- `src/server.js` — mendaftarkan `/api/lessons`, pesan batas video 50 MB
- `schema.sql`, `database/setup.sql` — tabel `quiz_results`, kolom `videos.duration_seconds`
- `client/src/pages/KelasVideo.jsx` — form tautan/unggah, pemutar, hapus, urutan video
- `client/src/pages/Riwayat.jsx` — filter nilai & waktu, hapus riwayat, ikut menampilkan nilai kuis
- `client/src/App.jsx` — hanya menambah menu "Materi" (4 baris)
- `.env.example`, `README.md` — hanya menambah catatan di bagian akhir
- `client/dist/` — hasil build ulang

Tidak ada file lain yang diubah. Jalankan: `npm install` (root dan `client`), lalu `npm start`.
