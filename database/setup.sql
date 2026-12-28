-- QalaMu - skema MySQL 8.0+ (aman dijalankan berulang kali; dipakai server saat start dan oleh npm run db:setup)
-- Database harus memakai utf8mb4 (untuk huruf Arab dan harakat): CREATE DATABASE qalamu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  -- Kolasi *_ci membuat nama pengguna unik tanpa peduli huruf besar/kecil (sama dengan pemeriksaan di API)
  username VARCHAR(100) UNIQUE,
  gender VARCHAR(20),
  role VARCHAR(20) NOT NULL DEFAULT 'siswa',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_gender_check CHECK (gender IN ('laki-laki', 'perempuan')),
  CONSTRAINT users_role_check CHECK (role IN ('siswa', 'guru', 'admin')),
  INDEX idx_users_role (role)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS corrections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  recognized_text TEXT,
  corrected_text TEXT,
  feedback TEXT,
  score INT,
  total_words INT,
  correct_words INT,
  mistakes MEDIUMTEXT,
  ai_model VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_corrections_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_corrections_user (user_id, id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reminders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  arabic TEXT NOT NULL,
  latin TEXT NOT NULL,
  translation TEXT NOT NULL,
  source VARCHAR(255)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS videos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  file_path VARCHAR(255),
  link_url TEXT,
  mime VARCHAR(100),
  created_by INT,
  duration_seconds INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_videos_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_videos_created (created_at, id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quiz_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  chapter_id INT NOT NULL,
  chapter_title VARCHAR(255) NOT NULL,
  score INT NOT NULL,
  correct INT NOT NULL,
  total INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_quiz_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_quiz_results_user (user_id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- API key Gemini per pengguna (key disimpan terenkripsi; maksimal satu key aktif per pengguna)
CREATE TABLE IF NOT EXISTS gemini_keys (
  id INT AUTO_INCREMENT PRIMARY KEY,
  api_key_enc TEXT NOT NULL,
  key_last4 VARCHAR(8) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  user_id INT NOT NULL,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_gemini_keys_owner FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_gemini_keys_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_gemini_keys_user (user_id, is_active)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Migration: skema lama menyimpan satu key global milik admin; pindahkan ke pemilik (user_id).
-- Aman dijalankan berulang; pada database baru tidak mengubah apa pun.
SET @gemini_owner_col := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gemini_keys' AND COLUMN_NAME = 'user_id'
);
SET @gemini_owner_sql := IF(@gemini_owner_col = 0, 'ALTER TABLE gemini_keys ADD COLUMN user_id INT NULL', 'SELECT 1');
PREPARE gemini_owner_stmt FROM @gemini_owner_sql;
EXECUTE gemini_owner_stmt;
DEALLOCATE PREPARE gemini_owner_stmt;

UPDATE gemini_keys
   SET user_id = COALESCE(created_by, (SELECT id FROM users ORDER BY id LIMIT 1))
 WHERE user_id IS NULL;

SET @gemini_owner_notnull := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gemini_keys'
    AND COLUMN_NAME = 'user_id' AND IS_NULLABLE = 'YES'
);
SET @gemini_owner_notnull_sql := IF(@gemini_owner_notnull = 1, 'ALTER TABLE gemini_keys MODIFY user_id INT NOT NULL', 'SELECT 1');
PREPARE gemini_owner_stmt FROM @gemini_owner_notnull_sql;
EXECUTE gemini_owner_stmt;
DEALLOCATE PREPARE gemini_owner_stmt;

SET @gemini_owner_fk := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gemini_keys' AND CONSTRAINT_NAME = 'fk_gemini_keys_owner'
);
SET @gemini_owner_fk_sql := IF(@gemini_owner_fk = 0, 'ALTER TABLE gemini_keys ADD CONSTRAINT fk_gemini_keys_owner FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE', 'SELECT 1');
PREPARE gemini_owner_stmt FROM @gemini_owner_fk_sql;
EXECUTE gemini_owner_stmt;
DEALLOCATE PREPARE gemini_owner_stmt;

SET @gemini_owner_idx := (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gemini_keys' AND INDEX_NAME = 'idx_gemini_keys_user'
);
SET @gemini_owner_idx_sql := IF(@gemini_owner_idx = 0, 'ALTER TABLE gemini_keys ADD INDEX idx_gemini_keys_user (user_id, is_active)', 'SELECT 1');
PREPARE gemini_owner_stmt FROM @gemini_owner_idx_sql;
EXECUTE gemini_owner_stmt;
DEALLOCATE PREPARE gemini_owner_stmt;

-- Catatan setiap pemanggilan Gemini (untuk chart pemakaian). key_id NULL = key dari .env
CREATE TABLE IF NOT EXISTS gemini_usage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  key_id INT,
  user_id INT,
  model VARCHAR(60) NOT NULL,
  prompt_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  total_tokens INT NOT NULL DEFAULT 0,
  ok TINYINT(1) NOT NULL DEFAULT 1,
  status_code INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usage_key FOREIGN KEY (key_id) REFERENCES gemini_keys(id) ON DELETE SET NULL,
  CONSTRAINT fk_usage_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_usage_created (created_at)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Expert Judgement: penilaian guru atas koreksi AI. Hasil AI di tabel corrections tidak pernah ditimpa;
-- setiap penilaian ulang menjadi baris baru sehingga riwayatnya tetap ada.
CREATE TABLE IF NOT EXISTS expert_validations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  correction_id INT NOT NULL,
  guru_id INT,
  decision VARCHAR(20) NOT NULL,
  skor_baca INT NOT NULL,
  skor_koreksi INT NOT NULL,
  skor_penjelasan INT NOT NULL,
  final_text TEXT,
  missed TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_validations_decision CHECK (decision IN ('disetujui', 'revisi', 'ditolak')),
  CONSTRAINT chk_validations_scores CHECK (
    skor_baca BETWEEN 1 AND 4 AND skor_koreksi BETWEEN 1 AND 4 AND skor_penjelasan BETWEEN 1 AND 4
  ),
  CONSTRAINT fk_validations_correction FOREIGN KEY (correction_id) REFERENCES corrections(id) ON DELETE CASCADE,
  CONSTRAINT fk_validations_guru FOREIGN KEY (guru_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_validations_correction (correction_id, id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Tambah kolom ai_model pada database lama (MySQL belum mendukung ADD COLUMN IF NOT EXISTS)
SET @ai_model_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'corrections' AND COLUMN_NAME = 'ai_model'
);
SET @ai_model_sql := IF(@ai_model_exists = 0, 'ALTER TABLE corrections ADD COLUMN ai_model VARCHAR(100)', 'SELECT 1');
PREPARE ai_model_stmt FROM @ai_model_sql;
EXECUTE ai_model_stmt;
DEALLOCATE PREPARE ai_model_stmt;

-- Migrasi data lama ('dosen'/'user' -> 'guru'/'siswa'); tidak berbuat apa-apa bila sudah bersih
UPDATE users SET role = 'guru' WHERE role = 'dosen';
UPDATE users SET role = 'siswa' WHERE role = 'user';

-- View agar guru & siswa mudah dilihat terpisah
CREATE OR REPLACE VIEW guru AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'guru';

CREATE OR REPLACE VIEW siswa AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'siswa';
