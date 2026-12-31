// Membuat tabel + data awal memakai DATABASE_URL dari .env
// Pemakaian: npm run db:setup
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum diisi di .env');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  options: '-c timezone=UTC',
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'setup.sql'), 'utf8');
    await pool.query(sql);
    if (process.argv.includes('--demo')) {
      if (process.env.NODE_ENV === 'production') throw new Error('Data demo tidak boleh dibuat saat NODE_ENV=production');
      await pool.query(fs.readFileSync(path.join(__dirname, '..', 'database', 'seed-demo.sql'), 'utf8'));
      console.log('Data demo dibuat (admin@qalamu.id, guru1@qalamu.id, siswa1@qalamu.id).');
    }
    const { rows } = await pool.query(
      'SELECT role, CAST(COUNT(*) AS INTEGER) AS jumlah FROM users GROUP BY role ORDER BY role'
    );
    console.log('Database siap. Isi tabel users:');
    console.table(rows);
  } catch (err) {
    console.error('Gagal menyiapkan database:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
