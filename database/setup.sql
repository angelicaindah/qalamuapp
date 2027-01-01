-- QalaMu PostgreSQL schema; safe to run repeatedly via npm run db:setup.
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(100) UNIQUE,
  gender VARCHAR(20),
  role VARCHAR(20) NOT NULL DEFAULT 'siswa',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_gender_check CHECK (gender IN ('laki-laki', 'perempuan')),
  CONSTRAINT users_role_check CHECK (role IN ('siswa', 'guru', 'admin'))
);

-- Hitungan salah sandi berturut-turut (untuk fitur Lupa Sandi)
ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_logins INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS corrections (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_path VARCHAR(255) NOT NULL,
  recognized_text TEXT,
  corrected_text TEXT,
  feedback TEXT,
  score INTEGER,
  total_words INTEGER,
  correct_words INTEGER,
  mistakes TEXT,
  ai_model VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Isi foto tulisan disimpan di database agar tidak hilang saat server deploy ulang
ALTER TABLE corrections ADD COLUMN IF NOT EXISTS image_data BYTEA;

ALTER TABLE corrections ADD COLUMN IF NOT EXISTS ai_model VARCHAR(100);

CREATE TABLE IF NOT EXISTS reminders (
  id SERIAL PRIMARY KEY,
  arabic TEXT NOT NULL,
  latin TEXT NOT NULL,
  translation TEXT NOT NULL,
  source VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS videos (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  file_path VARCHAR(255),
  link_url TEXT,
  mime VARCHAR(100),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  duration_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE videos ADD COLUMN IF NOT EXISTS duration_seconds INTEGER;

CREATE TABLE IF NOT EXISTS quiz_results (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chapter_id INTEGER NOT NULL,
  chapter_title VARCHAR(255) NOT NULL,
  score INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gemini_keys (
  id SERIAL PRIMARY KEY,
  api_key_enc TEXT NOT NULL,
  key_last4 VARCHAR(8) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gemini_usage (
  id SERIAL PRIMARY KEY,
  key_id INTEGER REFERENCES gemini_keys(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  model VARCHAR(60) NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  ok BOOLEAN NOT NULL DEFAULT TRUE,
  status_code INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS expert_validations (
  id SERIAL PRIMARY KEY,
  correction_id INTEGER NOT NULL REFERENCES corrections(id) ON DELETE CASCADE,
  guru_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  decision VARCHAR(20) NOT NULL,
  skor_baca INTEGER NOT NULL,
  skor_koreksi INTEGER NOT NULL,
  skor_penjelasan INTEGER NOT NULL,
  final_text TEXT,
  missed TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_validations_decision CHECK (decision IN ('disetujui', 'revisi', 'ditolak')),
  CONSTRAINT chk_validations_scores CHECK (
    skor_baca BETWEEN 1 AND 4 AND skor_koreksi BETWEEN 1 AND 4 AND skor_penjelasan BETWEEN 1 AND 4
  )
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username));
CREATE INDEX IF NOT EXISTS idx_corrections_user ON corrections(user_id, id);
CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at, id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user ON quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_gemini_keys_user ON gemini_keys(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_usage_created ON gemini_usage(created_at);
ALTER TABLE expert_validations ADD COLUMN IF NOT EXISTS final_score INTEGER;

CREATE INDEX IF NOT EXISTS idx_validations_correction ON expert_validations(correction_id, id);

DROP TRIGGER IF EXISTS gemini_keys_updated_at ON gemini_keys;
DROP FUNCTION IF EXISTS set_gemini_keys_updated_at();

-- Database lama: lepas aturan peran lama DULU, baru ubah nilainya
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint
             WHERE conrelid = 'users'::regclass AND conname = 'users_role_check'
               AND pg_get_constraintdef(oid) NOT LIKE '%siswa%') THEN
    ALTER TABLE users DROP CONSTRAINT users_role_check;
    UPDATE users SET role = 'guru' WHERE role = 'dosen';
    UPDATE users SET role = 'siswa' WHERE role = 'user';
    ALTER TABLE users ALTER COLUMN role SET DEFAULT 'siswa';
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('siswa','guru','admin'));
  END IF;
END $$;

UPDATE users SET role = 'guru' WHERE role = 'dosen';
UPDATE users SET role = 'siswa' WHERE role = 'user';

CREATE OR REPLACE VIEW guru AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'guru';

CREATE OR REPLACE VIEW siswa AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'siswa';