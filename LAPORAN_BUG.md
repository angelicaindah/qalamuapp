# Laporan Analisis & Perbaikan Bug — QalaMu

Aplikasi: Node.js/Express + PostgreSQL (backend) dan React/Vite (klien). Metode: membaca seluruh kode (backend, skema SQL, 9 halaman klien), menjalankan server sungguhan di PostgreSQL 16, mengirim permintaan uji untuk membuktikan bug, memperbaiki, lalu menulis tes regresi.

**Hasil:** 33 temuan, semuanya diperbaiki. Tes otomatis: sebelum 10 lulus dan 13 gagal (dari 23); sesudah 22 lulus, 0 gagal. `npm audit`: 0 kerentanan (backend dan klien). Build klien berhasil.

Kolom "Bukti": **Terbukti** = direproduksi lewat permintaan nyata sebelum diperbaiki; **Analisis kode** = disimpulkan dari kode dan diverifikasi oleh tes regresi sesudah perbaikan.

## A. Keamanan

| # | Tingkat | Masalah | Bukti | Perbaikan |
|---|---|---|---|---|
| 1 | Kritis | `database/setup.sql` membuat akun **admin@qalamu.id / Admin12345** (dan guru/siswa) di setiap database, termasuk server publik | Terbukti (login 200) | Data demo dipindah ke `database/seed-demo.sql`; hanya dibuat lewat `npm run db:seed`, yang menolak jalan bila `NODE_ENV=production` |
| 2 | Tinggi | Bila `GURU_CODE` kosong (bawaan), siapa pun bisa mendaftar sebagai guru lalu melihat nama, email, dan seluruh hasil tulisan siswa | Terbukti (daftar guru tanpa kode → 201) | Pendaftaran guru/admin wajib kode dari server; tanpa kode di `.env`, ditutup |
| 3 | Tinggi | Batas 10x percobaan login bisa dilewati dengan mengganti header `X-Forwarded-For` (`TRUST_PROXY=1` ada di `.env`, padahal tanpa proxy) | Terbukti (14 percobaan, tak ada 429) | Tambah pembatas **per email**; dokumentasi `TRUST_PROXY` |
| 4 | Tinggi | Admin bisa menurunkan perannya sendiri, sehingga tidak ada admin tersisa dan panel Kelola Akun tak bisa dibuka lagi | Terbukti (admin seed berubah jadi siswa) | Server menolak ubah peran sendiri; dropdown/tombol hapus dinonaktifkan untuk akun sendiri |
| 5 | Tinggi | Token login 7 hari tidak memeriksa akun: akun yang dihapus atau diturunkan perannya masih diterima endpoint biasa | Analisis kode | Middleware `auth` memeriksa akun di database di setiap permintaan; peran selalu dibaca dari DB |
| 6 | Sedang | Token login (7 hari) ditaruh di URL pemutar video (`?t=`) sehingga tertulis di log dan riwayat browser | Analisis kode | Token putar khusus satu video, berlaku 10 menit (`POST /api/videos/:id/play-token`); token login ditolak di URL |
| 7 | Sedang | Guru bisa membaca riwayat koreksi akun **mana pun** (termasuk admin/guru lain) lewat ID | Terbukti (200) | Hanya akun berperan siswa; selain itu 404 |
| 8 | Sedang | Pendaftaran tanpa batas; `bcrypt.hashSync` memblokir server; sandi 100 KB diterima; bcrypt diam-diam memotong sandi >72 byte | Terbukti | Pembatas pendaftaran, `bcrypt` asinkron, sandi maks. 72 byte, waktu login seragam untuk email tak dikenal |
| 9 | Sedang | Jenis foto hanya mengikuti klaim browser; berkas palsu berlabel `image/png` diterima dan dikirim ke AI | Analisis kode | Jenis ditentukan dari isi berkas (PNG/JPEG/WEBP) |
| 10 | Sedang | Hapus akun tidak menghapus foto tulisan siswa dari disk (data pribadi tertinggal) | Analisis kode | Foto ikut dihapus; juga dibersihkan bila simpan ke DB gagal |
| 11 | Sedang | Batas durasi YouTube 10 menit: bila YouTube API gagal, server memercayai durasi dari browser; siaran langsung (durasi 0) lolos | Analisis kode | Bila kunci API diisi, kegagalan cek → 503 (bukan percaya browser); durasi 0 ditolak |
| 12 | Tinggi | File `.env` (JWT_SECRET 19 karakter, kata sandi database) ikut di dalam zip | Terbukti | `.env` tidak disertakan di paket perbaikan. **Ganti `JWT_SECRET` (≥32 karakter acak) dan sandi database bila zip pernah dibagikan.** Server kini memberi peringatan bila secret <32 karakter (menolak jalan di production) |

## B. Kestabilan dan data

| # | Tingkat | Masalah | Bukti | Perbaikan |
|---|---|---|---|---|
| 13 | Sedang | ID non-angka atau terlalu besar (`/api/corrections/abc`, `.../99999999999`) → HTTP **500** di 7 endpoint | Terbukti | Validasi `:id` terpusat → 404 |
| 14 | Sedang | Dua orang memilih username sama bersamaan → 500 | Terbukti | Tangani pelanggaran UNIQUE → 409; indeks unik `LOWER(username)` di database |
| 15 | Sedang | Admin ubah/hapus pengguna yang tidak ada → 200 "berhasil" palsu | Terbukti | 404 |
| 16 | Sedang | Koneksi PostgreSQL menganggur yang putus (DB restart) mematikan seluruh server; tidak ada penutupan rapi | Analisis kode | `pool.on('error')`, SIGTERM/SIGINT, log `unhandledRejection` |
| 17 | Sedang | `schema.sql` men-DROP/ADD constraint dan UPDATE tabel `users` di **setiap** start (mengunci tabel, bentrok bila 2 instance) | Analisis kode | Migrasi hanya jalan bila constraint lama ada (diuji dari DB lama; start ke-4 = 4 ms) |
| 18 | Rendah | Indeks `corrections(user_id)` dan `quiz_results(user_id)` hanya ada di `setup.sql`, tidak di jalur start server | Analisis kode | Dipindah ke `schema.sql` |
| 19 | Rendah | Laporan error/NaN bila `mistakes` berisi `null` atau kunci seperti `constructor` | Analisis kode | Validasi isi; tes regresi |
| 20 | Rendah | Pengiriman kuis tanpa batas membanjiri tabel nilai | Analisis kode | Maks. 60 per 15 menit per pengguna |

## C. Proyek, tes, dokumentasi

| # | Tingkat | Masalah | Bukti | Perbaikan |
|---|---|---|---|---|
| 21 | Sedang | `npm test` ikut menjalankan folder usang `qalamu-materi/` (modul SQLite tak lengkap) → 13 dari 23 tes gagal | Terbukti | Folder dan 6 file `.patch` dipindah ke `_arsip/`; `npm test` hanya menjalankan `test/` |
| 22 | Sedang | Tes memakai `QALAMU_DB_PATH` (sisa SQLite), sehingga menulis ke database di `.env` dan folder `uploads/` asli | Analisis kode | Wajib `TEST_DATABASE_URL`, folder upload sementara |
| 23 | Rendah | README/HOSTINGER masih menyebut SQLite, `QALAMU_DB_PATH`, dan akun bawaan | Terbukti | Diperbarui |

## D. Tampilan (klien)

| # | Tingkat | Masalah | Perbaikan |
|---|---|---|---|
| 24 | Sedang | Tombol **Demo Siswa/Guru/Admin** memakai akun yang tidak ada (`siswa@qalamu.id`, sandi `Qalamu123`) → selalu 401 (terbukti), dan tampil juga di produksi | Memakai akun seed yang benar; hanya tampil saat pengembangan atau `VITE_SHOW_DEMO=true` |
| 25 | Sedang | Daftar sebagai guru: kolom kode hanya muncul untuk admin, padahal server meminta kode guru | Kolom kode tampil untuk guru dan admin |
| 26 | Tinggi | **Hasil koreksi** hanya menampilkan skor dan catatan; teks terbaca, teks terkoreksi, dan daftar kesalahan tidak pernah tampil | Ditampilkan lengkap, termasuk kategori dan penjelasan |
| 27 | Sedang | Koreksi: memilih foto yang sama lagi tidak bereaksi; hasil lama tetap tampil saat gagal; kebocoran memori pratinjau; tanpa cek tipe/ukuran; `capture` memaksa kamera (tak bisa pilih galeri) | Semua diperbaiki |
| 28 | Sedang | Profil tidak punya formulir nama pengguna/jenis kelamin (API ada), dan "Laporan Skor per kategori" yang dijanjikan Beranda tidak tampil | Formulir profil dan laporan per kategori ditambahkan |
| 29 | Sedang | Sesi habis/akun dihapus tidak otomatis keluar; gangguan jaringan saat memuat awal menghapus token (logout paksa) | 401 → kembali ke login; token hanya dibuang bila server menolaknya |
| 30 | Sedang | Panel Admin: hapus akun tanpa konfirmasi, error ditelan diam-diam, pilihan dropdown bisa tak sinkron | Konfirmasi, pesan error, muat ulang data |
| 31 | Rendah | Panel Guru: klik cepat antar siswa bisa menampilkan riwayat siswa yang salah; error ditelan | Jawaban terlambat diabaikan; status memuat dan error |
| 32 | Rendah | Riwayat: "hapus semua" berhenti di kegagalan pertama; Kelas Video: error muat ditelan, unggah tanpa `onabort`/`ontimeout`; halaman login tetap tampil saat sudah masuk | Diperbaiki |
| 33 | Rendah | Judul ganda di 4 halaman; `BottomNav.jsx` kode mati dengan rute salah | Judul ganda dihapus; file dihapus |

## Yang perlu Anda lakukan
1. Salin `.env` Anda sendiri ke folder proyek (tidak disertakan). Isi `JWT_SECRET` ≥32 karakter acak, `ADMIN_CODE`, dan `GURU_CODE`.
2. `npm install`, lalu `cd client && npm install && npm run build` (folder `client/dist` sudah dibuild ulang).
3. Database lama aman: jalankan `npm run db:setup` (migrasi otomatis, tanpa menghapus data). Akun demo lama yang sudah ada di database tetap ada; **hapus atau ganti sandinya** bila server publik.
4. Tes: buat database kosong lalu `TEST_DATABASE_URL=postgresql://... npm test`.

## Batas pemeriksaan (jujur)
"Bug 0" tidak bisa dibuktikan oleh siapa pun; yang bisa dipastikan adalah semua temuan di atas sudah direproduksi atau dianalisis, diperbaiki, dan ditutup dengan tes. Hal yang **belum** saya uji:
- Tampilan klien tidak diuji di browser sungguhan (hanya build sukses dan API diuji). Mohon klik-coba alur login, koreksi foto, profil, kelola akun, dan putar video.
- Koreksi AI memakai mode mock di sini (tidak ada `GEMINI_API_KEY`); akurasi koreksi Gemini/Claude dan pemeriksaan durasi YouTube (IFrame API/`YOUTUBE_API_KEY`) tidak dapat diuji.
- Isi materi bahasa Arab (kosakata, dialog, kunci jawaban) hanya diperiksa konsistensi datanya (6 bab, 10 soal, kunci valid), bukan kebenaran isinya. Sebaiknya ditinjau guru bahasa Arab.
- Batas desain yang tidak diubah: token login disimpan di `localStorage` (rentan jika ada celah XSS) dan token tidak bisa dicabut satuan sebelum 7 hari (akun yang dihapus/dinonaktifkan sudah langsung ditolak).
- Tanpa `GEMINI_API_KEY`/`ANTHROPIC_API_KEY`, server mengembalikan hasil koreksi **palsu** (mock) ke siswa. Pastikan salah satu kunci terisi di produksi.
