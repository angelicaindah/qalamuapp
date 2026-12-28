# QalaMu Backend

REST API (Node.js + Express + PostgreSQL) untuk aplikasi QalaMu.

## Persyaratan
Node.js **22.13 atau lebih baru** dan PostgreSQL.

## Menjalankan
```bash
npm install
cp .env.example .env     # lalu isi JWT_SECRET, DATABASE_URL (dan GEMINI_API_KEY bila ada)
createdb qalamu          # hanya bila database belum dibuat di provider
npm run db:setup         # membuat tabel (aman diulang). Tidak membuat akun apa pun.
npm run db:seed          # OPSIONAL, hanya untuk uji coba lokal: membuat akun contoh (lihat HOSTINGER.md)
npm run dev
```
Server: http://localhost:3000

## Endpoint
Header untuk endpoint bertanda 🔒: `Authorization: Bearer <token>`

| Layar | Method | Endpoint | Body |
|---|---|---|---|
| Create Acc 1 | POST | /api/auth/register | name, email, password |
| Login | POST | /api/auth/login | email, password |
| Create Acc 2 🔒 | PUT | /api/profile | username, gender (`laki-laki`/`perempuan`) |
| Dashboard 🔒 | GET | /api/me | - |
| Dashboard 🔒 | GET | /api/reminder/today | - |
| Koreksi 🔒 | POST | /api/corrections | multipart, field `image` |
| Riwayat 🔒 | GET | /api/corrections | - |
| Detail 🔒 | GET | /api/corrections/:id | - |
| Foto 🔒 | GET | /api/corrections/:id/image | - |
| Laporan peningkatan 🔒 | GET | /api/report | - |
| Hapus 🔒 | DELETE | /api/corrections/:id | - |

Tanpa `GEMINI_API_KEY` (atau `ANTHROPIC_API_KEY`), endpoint koreksi mengembalikan data mock.

### Model Gemini yang Direkomendasikan
Fitur koreksi menganalisis foto tulisan tangan Bahasa Arab, membaca harakat, serta mengecek tata bahasa (nahwu & sharaf) dan kaidah penulisan.
- **`gemini-2.5-flash`** (Default): Model multimodal terbaik untuk OCR gambar, sangat cepat (latensi rendah), akurat mengenali tanda baca/harakat Arab, dan sangat hemat biaya/kuota gratis Google AI Studio.
- **`gemini-2.5-pro`**: Alternatif jika membutuhkan penalaran linguistik yang lebih mendalam untuk kalimat-kalimat Arab tingkat lanjut.

## Aturan kata sandi
Kata sandi baru (saat daftar) minimal 8 karakter, mengandung 1 huruf besar dan 1 angka. Login tidak memeriksa aturan ini, jadi akun lama dengan sandi lama tetap bisa masuk.

## Pengaturan hosting (opsional)
Semua diatur lewat environment variable; bila tidak diisi, perilakunya sama seperti biasa.

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | Koneksi PostgreSQL dalam format `postgresql://USER:PASSWORD@HOST:5432/NAMA_DATABASE` (wajib) |
| `DATABASE_SSL` | Isi `true` bila database mewajibkan koneksi SSL |
| `TRUST_PROXY` | Jumlah proxy di depan server (umumnya `1` di hosting) agar pembatas login membaca IP pengguna dengan benar |
| `UPLOAD_DIR` | Lokasi penyimpanan foto tulisan (default: folder `uploads/`) |
| `ADMIN_CODE` / `GURU_CODE` | Kode rahasia pendaftaran peran admin / guru. **Bila kosong, pendaftaran peran itu ditutup** (admin dapat menaikkan peran lewat menu Kelola Akun) |
| `YOUTUBE_API_KEY` | Disarankan: membuat batas 10 menit video YouTube diperiksa server (tanpa ini, durasi dikirim browser guru dan bisa dipalsukan) |
| `REGISTER_LIMIT` | Batas pendaftaran per IP per jam (default 30) |
| `VITE_SHOW_DEMO` | Saat `npm run build` di folder client: `true` memunculkan tombol akun demo di halaman login (default hanya saat pengembangan) |

Untuk disk permanen, arahkan `UPLOAD_DIR` ke folder di disk tersebut; folder induknya harus sudah ada.

> `TRUST_PROXY` hanya boleh diisi bila server benar-benar berada di belakang proxy (Nginx, hosting). Tanpa proxy, pengguna dapat memalsukan header `X-Forwarded-For`; pembatas login per email tetap melindungi, tetapi pembatas per IP menjadi tidak akurat.

## Tes otomatis
```bash
createdb qalamu_test   # database KOSONG khusus tes
TEST_DATABASE_URL=postgresql://USER:SANDI@localhost:5432/qalamu_test npm test
```
Tes wajib memakai `TEST_DATABASE_URL` (tidak pernah membaca `.env`) dan folder upload sementara, jadi data asli tidak tersentuh.

## Materi, Kuis, Kelas Video, dan Riwayat (pembaruan)
| Method | Endpoint | Keterangan |
|---|---|---|
| GET | /api/lessons | Daftar 6 bab materi + nilai terbaik pengguna |
| GET | /api/lessons/:id | Isi materi satu bab + 10 soal kuis (tanpa kunci jawaban) |
| POST | /api/lessons/:id/quiz | Body `{answers:[...]}`; dinilai di server, nilai disimpan ke riwayat |
| GET | /api/lessons/results | Riwayat nilai kuis milik pengguna |
| DELETE | /api/lessons/results/:id | Hapus satu riwayat kuis |

Kelas Video: tautan **YouTube** maksimal **10 menit**; unggah dari perangkat hanya **MP4** maksimal **50 MB**. Daftar video diurutkan dari yang terbaru. Tabel baru `quiz_results` dan kolom `videos.duration_seconds` dibuat otomatis saat server dijalankan (juga ada di `database/setup.sql`).
