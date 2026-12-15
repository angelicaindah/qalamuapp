# Database & Hosting QalaMu di Hostinger

## Penting: jenis paket Hostinger
Aplikasi ini memakai **PostgreSQL**. Hosting Hostinger biasa (Premium/Business/Cloud) hanya menyediakan **MySQL/MariaDB**, jadi tidak bisa dipakai tanpa mengubah kode.
Gunakan **Hostinger VPS** (Ubuntu), lalu pasang PostgreSQL di sana. Langkahnya di bawah.

## 1. Pasang PostgreSQL dan buat database
```bash
sudo apt update && sudo apt install -y postgresql
sudo -u postgres psql <<'SQL'
CREATE USER qalamu_user WITH PASSWORD 'GANTI_PASSWORD_DB';
CREATE DATABASE qalamu OWNER qalamu_user;
SQL
```

## 2. Pasang Node.js 22 dan unggah project
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
# unggah/clone project ke /var/www/qalamu, lalu:
cd /var/www/qalamu && npm install
cd client && npm install && npm run build && cd ..
```

## 3. Hubungkan ke .env
```bash
cp .env.example .env
nano .env     # isi JWT_SECRET (acak, panjang), password di DATABASE_URL, dan kode admin/guru (ADMIN_CODE, GURU_CODE)
```
Password di `DATABASE_URL` harus sama dengan password pada langkah 1.
Bila password mengandung karakter khusus (`@ : / #`), ubah menjadi bentuk URL-encoded.

## 4. Buat tabel dan isi data awal
```bash
npm run db:setup
```
Perintah ini membuat tabel `users`, `corrections`, `reminders`, `videos`, view `guru` dan `siswa`, serta akun contoh. Aman dijalankan ulang.

## 5. Jalankan server
```bash
sudo npm install -g pm2
pm2 start src/server.js --name qalamu
pm2 save && pm2 startup
```
Arahkan domain ke port 3000 memakai Nginx (reverse proxy) dan pasang SSL dengan Certbot.

**Penting untuk upload PDF/video:** Nginx secara bawaan menolak upload di atas 1 MB. Tambahkan di blok `server { ... }` pada konfigurasi Nginx-mu, lalu `sudo systemctl reload nginx`:
```nginx
client_max_body_size 250m;   # cukup untuk video 200 MB (batas video default)
``` Karena di belakang proxy, `TRUST_PROXY=1` sudah benar.

## Akun contoh
| Peran | Email | Kata sandi |
|---|---|---|
| Admin | admin@qalamu.id | Admin12345 |
| Guru | guru1@qalamu.id, guru2@qalamu.id | Guru12345 |
| Siswa | siswa1@qalamu.id sampai siswa3@qalamu.id | Siswa12345 |

**Segera ganti atau hapus akun contoh ini sebelum aplikasi dipakai publik.**

## Catatan
- Peran di aplikasi hanya tiga: `siswa`, `guru`, dan `admin`. Data guru dan siswa bisa dilihat terpisah lewat view:
  `SELECT * FROM guru;` dan `SELECT * FROM siswa;`
- Foto, video, dan PDF materi disimpan di folder server (`UPLOAD_DIR`), bukan di database. Sertakan folder itu dalam backup.
- Backup database: `pg_dump -U qalamu_user qalamu > backup.sql`
