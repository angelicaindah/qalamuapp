-- Jalankan sekali di Query Tool pgAdmin 4 pada database `qalamu`
-- Mengubah peran 'dosen' menjadi 'guru' pada data yang sudah ada.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
UPDATE users SET role = 'guru' WHERE role = 'dosen';
UPDATE users SET role = 'siswa' WHERE role = 'user';
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'siswa';
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('siswa', 'guru', 'admin'));

-- Akun demo lama dosen@qalamu.id menjadi guru@qalamu.id (cocok dengan tombol "Demo Guru")
UPDATE users SET email = 'guru@qalamu.id', name = 'Demo Guru'
WHERE email = 'dosen@qalamu.id'
  AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'guru@qalamu.id');

-- View penampil data guru dan siswa
CREATE OR REPLACE VIEW guru AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'guru';
CREATE OR REPLACE VIEW siswa AS
  SELECT id, name, email, username, gender, created_at FROM users WHERE role = 'siswa';
