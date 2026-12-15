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
