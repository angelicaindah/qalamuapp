-- =====================================================================
-- QalaMu - DATA DEMO (hanya untuk pengembangan/uji coba, JANGAN dipakai di server publik)
-- Jalankan: npm run db:seed   atau   psql "$DATABASE_URL" -f database/seed-demo.sql
-- =====================================================================
-- Kata sandi contoh (GANTI setelah login pertama):
--   admin@qalamu.id  -> Admin12345
--   guru1/guru2      -> Guru12345
--   siswa1..siswa3   -> Siswa12345
INSERT INTO users (name, email, password_hash, username, gender, role) VALUES
  ('Admin QalaMu',     'admin@qalamu.id',  '$2a$10$o4ah3F5IevaHGo4eBkuA5ue1Yz9qce2YdPpE0xFocfApT/.ag3QCm', 'admin',  'laki-laki', 'admin'),
  ('Ustadz Ahmad',     'guru1@qalamu.id',  '$2a$10$A99pziGBFp6EptvO/Njhc.OnBihdqq.PcxYcDlpVyqFwgDO9G6Pvy', 'ahmad.guru',  'laki-laki', 'guru'),
  ('Ustadzah Fatimah', 'guru2@qalamu.id',  '$2a$10$A99pziGBFp6EptvO/Njhc.OnBihdqq.PcxYcDlpVyqFwgDO9G6Pvy', 'fatimah.guru','perempuan','guru'),
  ('Budi Santoso',     'siswa1@qalamu.id', '$2a$10$X6bwfOGLXtmSV2CstPl2nOjUxV6475S1zgNlDIX3bTSvkYFahoJ1.', 'budi.s',    'laki-laki', 'siswa'),
  ('Siti Aisyah',      'siswa2@qalamu.id', '$2a$10$X6bwfOGLXtmSV2CstPl2nOjUxV6475S1zgNlDIX3bTSvkYFahoJ1.', 'siti.a',    'perempuan', 'siswa'),
  ('Rizky Pratama',    'siswa3@qalamu.id', '$2a$10$X6bwfOGLXtmSV2CstPl2nOjUxV6475S1zgNlDIX3bTSvkYFahoJ1.', 'rizky.p',   'laki-laki', 'siswa')
ON CONFLICT DO NOTHING;
