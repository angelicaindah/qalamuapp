const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// DATABASE_URL: mysql://USER:SANDI@HOST:3306/NAMA_DB
const pool = mysql.createPool({
  uri: process.env.DATABASE_URL || 'mysql://root@localhost:3306/qalamu',
  charset: 'utf8mb4',
  timezone: 'Z', // kolom TIMESTAMP dibaca sebagai UTC; browser yang menampilkannya sesuai zona pengguna
  multipleStatements: true,
  waitForConnections: true,
  connectionLimit: 10,
  // Isi DATABASE_SSL=true bila database berada di server terpisah yang mewajibkan SSL
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

pool.pool.on('connection', (conn) => conn.query("SET time_zone = '+00:00'"));

// Placeholder gaya "$1" diubah menjadi "?" (urutan kemunculan = urutan parameter)
function toMysql(text, params) {
  const out = [];
  const sql = text.replace(/\$(\d+)/g, (_, n) => { out.push(params[Number(n) - 1]); return '?'; });
  return { sql, params: out };
}

// Hasil dibentuk seperti pg: { rows, rowCount }. "INSERT ... RETURNING a, b" didukung lewat insertId.
async function query(text, params = []) {
  const ret = /^\s*INSERT\s+INTO\s+(\w+)[\s\S]*?\sRETURNING\s+([\s\S]+?)\s*$/i.exec(text);
  const base = ret ? text.slice(0, text.search(/\sRETURNING\s/i)) : text;
  const { sql, params: p } = toMysql(base, params);
  try {
    const [res] = await pool.query(sql, p);
    if (Array.isArray(res)) return { rows: res, rowCount: res.length };
    if (ret) {
      const [rows] = await pool.query(`SELECT ${ret[2]} FROM ${ret[1]} WHERE id = ?`, [res.insertId]);
      return { rows, rowCount: rows.length };
    }
    return { rows: [], rowCount: res.affectedRows, insertId: res.insertId };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') err.code = '23505'; // kode "unique_violation" yang dipakai route
    throw err;
  }
}
const get = async (text, params = []) => (await query(text, params)).rows[0] || null;
const all = async (text, params = []) => (await query(text, params)).rows;

const seedReminders = [
  ['لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', "La yukallifullahu nafsan illa wus'aha.", 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.', 'QS. Al-Baqarah: 286'],
  ['فَإِنَّ مَعَ الْعُسْرِ يُسْرًا إِنَّ مَعَ الْعُسْرِ يُسْرًا', "Fa inna ma'al 'usri yusra. Inna ma'al 'usri yusra.", 'Maka sesungguhnya beserta kesulitan ada kemudahan. Sesungguhnya beserta kesulitan ada kemudahan.', 'QS. Al-Insyirah: 5-6'],
  ['وَقُل رَّبِّ زِدْنِي عِلْمًا', "Wa qur rabbi zidni 'ilma.", 'Dan katakanlah, "Ya Tuhanku, tambahkanlah ilmu kepadaku."', 'QS. Thaha: 114'],
  ['أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', "Ala bidzikrillahi tathma'innul qulub.", 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.', "QS. Ar-Ra'd: 28"],
  ['إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', "Innallaha ma'ash-shabirin.", 'Sesungguhnya Allah bersama orang-orang yang sabar.', 'QS. Al-Baqarah: 153'],
  ['اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ', "Iqra' bismi rabbikalladzi khalaq.", 'Bacalah dengan (menyebut) nama Tuhanmu yang menciptakan.', "QS. Al-'Alaq: 1"],
  ['يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ', "Yarfa'illahulladzina amanu minkum wal-ladzina utul 'ilma darajat.", 'Allah akan mengangkat orang-orang yang beriman di antara kamu dan orang-orang yang diberi ilmu beberapa derajat.', 'QS. Al-Mujadilah: 11'],
  ['فَاذْكُرُونِي أَذْكُرْكُمْ', 'Fadzkuruni adzkurkum.', 'Maka ingatlah kepada-Ku, niscaya Aku ingat (pula) kepadamu.', 'QS. Al-Baqarah: 152'],
];

async function initDb() {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
  await pool.query(schema);
  for (const r of seedReminders) {
    const exists = await get('SELECT 1 FROM reminders WHERE source = $1', [r[3]]);
    if (!exists) {
      await query('INSERT INTO reminders (arabic, latin, translation, source) VALUES ($1,$2,$3,$4)', r);
    }
  }
}

module.exports = { pool, query, get, all, initDb };
