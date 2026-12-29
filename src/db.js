require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diisi. Salin .env.example menjadi .env dan atur koneksi PostgreSQL.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  options: '-c timezone=UTC',
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

const query = (text, params = []) => pool.query(text, params);
const get = async (text, params = []) => (await query(text, params)).rows[0] || null;
const all = async (text, params = []) => (await query(text, params)).rows;

const seedReminders = [
  ['لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', "La yukallifullahu nafsan illa wus'aha.", 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.', 'QS. Al-Baqarah: 286'],
  ['فَإِنَّ مَعَ الْعُسْرِ يُسْرًا إِنَّ مَعَ الْعُسْرِ يُسْرًا', "Fa inna ma'al 'usri yusra. Inna ma'al 'usri yusra.", 'Maka sesungguhnya beserta kesulitan ada kemudahan. Sesungguhnya beserta kesulitan ada kemudahan.', 'QS. Al-Insyirah: 5-6'],
  ['وَقُل رَّبِّ زِدْنِي عِلْمًا', "Wa qul rabbi zidni 'ilma.", 'Dan katakanlah, "Ya Tuhanku, tambahkanlah ilmu kepadaku."', 'QS. Thaha: 114'],
  ['أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', "Ala bidzikrillahi tathma'innul qulub.", 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.', "QS. Ar-Ra'd: 28"],
  ['إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', "Innallaha ma'ash-shabirin.", 'Sesungguhnya Allah bersama orang-orang yang sabar.', 'QS. Al-Baqarah: 153'],
  ['اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', "Iqra' bismi rabbikalladzi khalaq.", 'Bacalah dengan (menyebut) nama Tuhanmu yang menciptakan.', "QS. Al-'Alaq: 1"],
  ['يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ', "Yarfa'illahulladzina amanu minkum wal-ladzina utul 'ilma darajat.", 'Allah akan mengangkat orang-orang yang beriman di antara kamu dan orang-orang yang diberi ilmu beberapa derajat.', 'QS. Al-Mujadilah: 11'],
  ['فَاذْكُرُونِي أَذْكُرْكُمْ', 'Fadzkuruni adzkurkum.', 'Maka ingatlah kepada-Ku, niscaya Aku ingat (pula) kepadamu.', 'QS. Al-Baqarah: 152'],
];

async function initDb() {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
  await pool.query(schema);
  // Perbaikan salah ketik pada database yang sudah terisi (aman dijalankan berulang)
  await query("UPDATE reminders SET latin = REPLACE(latin, 'Wa qur rabbi', 'Wa qul rabbi') WHERE latin LIKE 'Wa qur rabbi%'");
  for (const r of seedReminders) {
    const exists = await get('SELECT 1 FROM reminders WHERE source = $1', [r[3]]);
    if (!exists) {
      await query('INSERT INTO reminders (arabic, latin, translation, source) VALUES ($1,$2,$3,$4)', r);
    }
  }
}

module.exports = { pool, query, get, all, initDb };