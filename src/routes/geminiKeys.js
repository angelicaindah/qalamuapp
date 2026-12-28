const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { encrypt, decrypt } = require('../secret');
const { GEMINI_MODEL, verifyKey } = require('../geminiKeys');

const router = express.Router();
router.use(auth);
router.param('id', auth.validId);

const bad = (message) => Object.assign(new Error(message), { expose: true });
const present = (r) => ({
  id: r.id,
  key_hint: `••••${r.key_last4}`,
  is_active: !!r.is_active,
  model: GEMINI_MODEL,
  created_at: r.created_at,
  updated_at: r.updated_at,
});
const cleanKey = (v) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < 20 || s.length > 200 || /\s/.test(s)) throw bad('API key tidak valid');
  return s;
};
const KEY_COLS = 'id, key_last4, is_active, created_at, updated_at';

const own = (id, userId) => db.get(
  'SELECT id, api_key_enc FROM gemini_keys WHERE id = $1 AND user_id = $2',
  [id, userId]
);

async function activate(conn, keyId, userId) {
  await conn.query('UPDATE gemini_keys SET is_active = 0 WHERE user_id = ?', [userId]);
  await conn.query('UPDATE gemini_keys SET is_active = 1 WHERE id = ? AND user_id = ?', [keyId, userId]);
}

router.get('/', async (req, res, next) => {
  try {
    const keys = await db.all(
      `SELECT ${KEY_COLS} FROM gemini_keys WHERE user_id = $1 ORDER BY id DESC`,
      [req.user.id]
    );
    res.json({ model: GEMINI_MODEL, keys: keys.map(present) });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  let conn;
  try {
    const key = cleanKey(req.body?.api_key);
    await verifyKey(key);
    conn = await db.pool.getConnection();
    await conn.beginTransaction();
    await conn.query('UPDATE gemini_keys SET is_active = 0 WHERE user_id = ?', [req.user.id]);
    const [r] = await conn.query(
      'INSERT INTO gemini_keys (api_key_enc, key_last4, user_id, created_by) VALUES (?,?,?,?)',
      [encrypt(key), key.slice(-4), req.user.id, req.user.id]
    );
    await conn.query('UPDATE gemini_keys SET is_active = 1 WHERE id = ?', [r.insertId]);
    await conn.commit();
    const row = await db.get(`SELECT ${KEY_COLS} FROM gemini_keys WHERE id = $1`, [r.insertId]);
    res.status(201).json(present(row));
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.post('/:id/connect', async (req, res, next) => {
  let conn;
  try {
    const row = await own(req.params.id, req.user.id);
    if (!row) return res.status(404).json({ message: 'API key tidak ditemukan' });
    let key;
    try {
      key = decrypt(row.api_key_enc);
    } catch {
      return res.status(400).json({ message: 'Key tersimpan tidak bisa dibuka (JWT_SECRET berubah). Masukkan ulang key ini.' });
    }
    await verifyKey(key);
    conn = await db.pool.getConnection();
    await conn.beginTransaction();
    await activate(conn, row.id, req.user.id);
    await conn.commit();
    const row2 = await db.get(`SELECT ${KEY_COLS} FROM gemini_keys WHERE id = $1`, [row.id]);
    res.json(present(row2));
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.patch('/:id', async (req, res, next) => {
  let conn;
  try {
    const row = await own(req.params.id, req.user.id);
    if (!row) return res.status(404).json({ message: 'API key tidak ditemukan' });
    const b = req.body || {};
    const key = b.api_key !== undefined ? cleanKey(b.api_key) : null;
    if (key) await verifyKey(key);
    if (key || b.is_active === false) {
      conn = await db.pool.getConnection();
      await conn.beginTransaction();
      if (key) {
        await conn.query(
          'UPDATE gemini_keys SET api_key_enc = ?, key_last4 = ? WHERE id = ?',
          [encrypt(key), key.slice(-4), row.id]
        );
      }
      if (b.is_active === false) {
        await conn.query('UPDATE gemini_keys SET is_active = 0 WHERE id = ?', [row.id]);
      }
      await conn.commit();
    }
    const row2 = await db.get(`SELECT ${KEY_COLS} FROM gemini_keys WHERE id = $1`, [row.id]);
    res.json(present(row2));
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const del = await db.query('DELETE FROM gemini_keys WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!del.rowCount) return res.status(404).json({ message: 'API key tidak ditemukan' });
    res.json({ message: 'API key dihapus' });
  } catch (err) { next(err); }
});

module.exports = router;
