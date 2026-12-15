-- =====================================================================
-- QalaMu - setup database PostgreSQL (aman dijalankan berulang kali)
-- Jalankan di pgAdmin 4 (Query Tool) atau: psql "$DATABASE_URL" -f database/setup.sql
-- =====================================================================

-- ---------- 1. TABEL (sama persis dengan schema.sql aplikasi) ----------
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  username TEXT UNIQUE,
  gender TEXT CHECK (gender IN ('laki-laki', 'perempuan')),
  role TEXT NOT NULL DEFAULT 'siswa' CHECK (role IN ('siswa', 'guru', 'admin')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Migrasi otomatis untuk database lama: peran 'dosen' menjadi 'guru'
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
UPDATE users SET role = 'guru' WHERE role = 'dosen';
UPDATE users SET role = 'siswa' WHERE role = 'user';
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'siswa';
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('siswa', 'guru', 'admin'));

CREATE TABLE IF NOT EXISTS corrections (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_path TEXT NOT NULL,
  recognized_text TEXT,
  corrected_text TEXT,
  feedback TEXT,
  score INTEGER,
  total_words INTEGER,
  correct_words INTEGER,
  mistakes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reminders (
  id SERIAL PRIMARY KEY,
  arabic TEXT NOT NULL,
  latin TEXT NOT NULL,
  translation TEXT NOT NULL,
  source TEXT
);

CREATE TABLE IF NOT EXISTS videos (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  file_path TEXT,
  link_url TEXT,
  mime TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS materials (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  file_path TEXT,
  file_name TEXT,
  file_size INTEGER,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_corrections_user ON corrections(user_id);
CREATE INDEX IF NOT EXISTS idx_materials_created ON materials(created_at DESC);

-- Akun demo lama dosen@qalamu.id menjadi guru@qalamu.id (cocok dengan tombol "Demo Guru")
UPDATE users SET email = 'guru@qalamu.id', name = 'Demo Guru'
WHERE email = 'dosen@qalamu.id'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'guru@qalamu.id');

-- ---------- 2. VIEW agar guru & siswa mudah dilihat terpisah ----------
CREATE OR REPLACE VIEW guru AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'guru';

CREATE OR REPLACE VIEW siswa AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'siswa';

-- ---------- 3. DATA AWAL ----------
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
ON CONFLICT (email) DO NOTHING;
