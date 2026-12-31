// API key Gemini per pengguna. Model dikunci ke gemini-3.6-flash.
const db = require('./db');
const { decrypt } = require('./secret');

const GEMINI_MODEL = 'gemini-3.6-flash';

// Key aktif milik pengguna: { id, key } bila berhasil, atau { error: 'no_user' | 'no_key' | 'decrypt_error' }.
async function getActiveKeyForUser(userId) {
  if (!userId) return { error: 'no_user' };
  const row = await db.get(
    'SELECT id, api_key_enc FROM gemini_keys WHERE user_id = $1 AND is_active = TRUE ORDER BY id DESC LIMIT 1',
    [userId]
  );
  if (!row) return { error: 'no_key' };
  try {
    return { id: row.id, key: decrypt(row.api_key_enc) };
  } catch {
    console.error(`API key Gemini aktif milik user ${userId} tidak bisa didekripsi (JWT_SECRET berubah?). Masukkan ulang lewat menu API Key Gemini.`);
    return { error: 'decrypt_error' };
  }
}

const reject = (status, message) => Object.assign(new Error(message), { expose: true, httpStatus: status });

// "Connect": memastikan key diterima Google dengan membaca info model (tidak memakai kuota generate).
// GEMINI_BASE_URL opsional (proxy / pengujian).
async function verifyKey(apiKey) {
  const base = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let res;
  try {
    // fetch, bukan SDK: SDK retry otomatis (maxRetries 4) yang bikin validasi key
    // lama berulang ketika Gemini balas 429/500.
    res = await fetch(`${base}/v1beta/models/${GEMINI_MODEL}`, {
      headers: { 'x-goog-api-key': apiKey },
      signal: controller.signal,
    });
  } catch (err) {
    console.error('Gagal menghubungi Gemini:', err?.message || err);
    throw reject(502, 'Tidak dapat menghubungi Gemini. Periksa koneksi internet server lalu coba lagi.');
  } finally {
    clearTimeout(timer);
  }

  const status = res.status;
  if (status === 400 || status === 401 || status === 403)
    throw reject(400, 'API key ditolak Gemini. Periksa kembali key-nya.');
  if (status === 404) throw reject(400, `Key valid, tetapi model ${GEMINI_MODEL} tidak tersedia untuk key ini.`);
  if (status === 429) throw reject(429, 'Kuota Gemini habis atau terlalu banyak permintaan. Coba lagi nanti.');
  if (!res.ok) {
    console.error('Gagal menghubungi Gemini:', status);
    throw reject(502, 'Tidak dapat menghubungi Gemini. Periksa koneksi internet server lalu coba lagi.');
  }
}

// Mencatat satu pemanggilan Gemini; kegagalan mencatat tidak boleh mengganggu koreksi
async function logUsage({ keyId = null, userId = null, model, usage = {}, ok = true, statusCode = null }) {
  try {
    await db.query(
      'INSERT INTO gemini_usage (key_id, user_id, model, prompt_tokens, output_tokens, total_tokens, ok, status_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [keyId, userId, model, usage.promptTokenCount || 0, usage.candidatesTokenCount || 0, usage.totalTokenCount || 0, ok, statusCode]
    );
  } catch (err) {
    console.error('Gagal mencatat pemakaian Gemini:', err.message);
  }
}

module.exports = { GEMINI_MODEL, getActiveKeyForUser, verifyKey, logUsage };
