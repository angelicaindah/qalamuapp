# Database & Hosting QalaMu di Hostinger

## Penting: jenis paket Hostinger
Aplikasi ini memakai **MySQL 8.0+** (atau MariaDB 10.5+), jadi cocok dengan hosting Hostinger biasa maupun VPS. Contoh di bawah untuk VPS Ubuntu; di hosting biasa buat database lewat hPanel dan isi `DATABASE_URL` dengan data yang diberikan.

## 1. Pasang MySQL dan buat database
```bash
sudo apt update && sudo apt install -y mysql-server
sudo mysql <<'SQL'
CREATE DATABASE qalamu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'qalamu_user'@'localhost' IDENTIFIED BY 'GANTI_PASSWORD_DB';
GRANT ALL PRIVILEGES ON qalamu.* TO 'qalamu_user'@'localhost';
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
Perintah ini membuat tabel `users`, `corrections`, `reminders`, `videos`, view `guru` dan `siswa`, dan indeks. Aman dijalankan ulang. Perintah ini **tidak** membuat akun apa pun; buat admin pertama lewat pendaftaran dengan `ADMIN_CODE` (atau `npm run db:seed` hanya untuk uji coba lokal).

## 5. Jalankan server
```bash
sudo npm install -g pm2
pm2 start src/server.js --name qalamu
pm2 save && pm2 startup
```
Arahkan domain ke port 3000 memakai Nginx (reverse proxy) dan pasang SSL dengan Certbot. Karena di belakang proxy, `TRUST_PROXY=1` sudah benar.

## Akun contoh (hanya setelah `npm run db:seed`, jangan di server publik)
| Peran | Email | Kata sandi |
|---|---|---|
| Admin | admin@qalamu.id | Admin12345 |
| Guru | guru1@qalamu.id, guru2@qalamu.id | Guru12345 |
| Siswa | siswa1@qalamu.id sampai siswa3@qalamu.id | Siswa12345 |

`npm run db:seed` menolak berjalan bila `NODE_ENV=production`. Jangan pernah membuat akun contoh ini di server yang dapat diakses publik.

## Catatan
- Peran di aplikasi hanya tiga: `siswa`, `guru`, dan `admin`. Data guru dan siswa bisa dilihat terpisah lewat view:
  `SELECT * FROM guru;` dan `SELECT * FROM siswa;`
- Foto dan video disimpan di folder server (`UPLOAD_DIR`), bukan di database. Sertakan folder itu dalam backup.
- Backup database: `mysqldump -u qalamu_user -p qalamu > backup.sql`
