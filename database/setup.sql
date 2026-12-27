-- =====================================================================
-- QalaMu - setup database PostgreSQL (aman dijalankan berulang kali)
-- Jalankan di pgAdmin 4 (Query Tool) atau: psql "$DATABASE_URL" -f database/setup.sql
-- Data demo (akun contoh) SENGAJA dipisah ke database/seed-demo.sql dan tidak ikut dibuat di sini.
-- =====================================================================

-- ---------- 1. TABEL (identik dengan schema.sql aplikasi) ----------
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

-- Migrasi database lama ('dosen'/'user' -> 'guru'/'siswa'). Hanya berjalan bila constraint lama masih ada,
-- sehingga restart server tidak mengunci tabel users dan aman dijalankan beberapa instance sekaligus.
DO $$
DECLARE def text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO def
    FROM pg_constraint WHERE conname = 'users_role_check' AND conrelid = 'users'::regclass;
  IF def IS NULL OR def NOT LIKE '%siswa%' THEN
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
    UPDATE users SET role = 'guru' WHERE role = 'dosen';
    UPDATE users SET role = 'siswa' WHERE role = 'user';
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('siswa', 'guru', 'admin'));
  END IF;
END $$;
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'siswa';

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

CREATE TABLE IF NOT EXISTS quiz_results (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chapter_id INTEGER NOT NULL,
  chapter_title TEXT NOT NULL,
  score INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE videos ADD COLUMN IF NOT EXISTS duration_seconds INTEGER;

-- Nama pengguna unik tanpa peduli huruf besar/kecil (sama dengan pemeriksaan di API)
DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_uq ON users (LOWER(username));
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'Indeks users_username_lower_uq dilewati: ada nama pengguna ganda (beda huruf besar/kecil). Rapikan datanya lalu jalankan ulang.';
END $$;

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_corrections_user ON corrections(user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user ON quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at DESC, id DESC);

-- Akun demo lama dosen@qalamu.id menjadi guru@qalamu.id (cocok dengan tombol "Demo Guru")
UPDATE users SET email = 'guru@qalamu.id', name = 'Demo Guru'
WHERE email = 'dosen@qalamu.id'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'guru@qalamu.id');

-- ---------- 2. VIEW agar guru & siswa mudah dilihat terpisah ----------
CREATE OR REPLACE VIEW guru AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'guru';

CREATE OR REPLACE VIEW siswa AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'siswa';

-- Expert Judgement: penilaian guru atas koreksi AI. Hasil AI di tabel corrections tidak pernah ditimpa;
-- setiap penilaian ulang menjadi baris baru sehingga riwayatnya tetap ada.
ALTER TABLE corrections ADD COLUMN IF NOT EXISTS ai_model TEXT;
CREATE TABLE IF NOT EXISTS expert_validations (
  id SERIAL PRIMARY KEY,
  correction_id INTEGER NOT NULL REFERENCES corrections(id) ON DELETE CASCADE,
  guru_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  decision TEXT NOT NULL CHECK (decision IN ('disetujui', 'revisi', 'ditolak')),
  skor_baca INTEGER NOT NULL CHECK (skor_baca BETWEEN 1 AND 4),
  skor_koreksi INTEGER NOT NULL CHECK (skor_koreksi BETWEEN 1 AND 4),
  skor_penjelasan INTEGER NOT NULL CHECK (skor_penjelasan BETWEEN 1 AND 4),
  final_text TEXT,
  missed TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_validations_correction ON expert_validations(correction_id, id DESC);