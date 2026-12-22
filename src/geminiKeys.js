// API key Gemini yang dikelola admin. Model dikunci ke gemini-2.5-flash.
const { GoogleGenAI } = require('@google/genai');
const db = require('./db');
const { decrypt } = require('./secret');

const GEMINI_MODEL = 'gemini-2.5-flash';

// Key aktif dari database: { id, key }, atau null bila tidak ada / tidak bisa dibuka
async function getActiveKey() {
  const row = await db.get('SELECT id, api_key_enc FROM gemini_keys WHERE is_active = 1 ORDER BY id DESC LIMIT 1');
  if (!row) return null;
  try {
    return { id: row.id, key: decrypt(row.api_key_enc) };
  } catch {
    console.error('API key Gemini aktif tidak bisa didekripsi (JWT_SECRET berubah?). Masukkan ulang lewat menu admin.');
    return null;
  }
}

const reject = (status, message) => Object.assign(new Error(message), { expose: true, httpStatus: status });

// "Connect": memastikan key diterima Google dengan membaca info model (tidak memakai kuota generate).
// GEMINI_BASE_URL opsional (proxy / pengujian).
async function verifyKey(apiKey) {
  const client = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { timeout: 15000, ...(process.env.GEMINI_BASE_URL ? { baseUrl: process.env.GEMINI_BASE_URL } : {}) },
  });
  try {
    await client.models.get({ model: GEMINI_MODEL });
  } catch (err) {
    const status = Number(err?.status);
    if (status === 400 || status === 401 || status === 403)
      throw reject(400, 'API key ditolak Gemini. Periksa kembali key-nya.');
    if (status === 404) throw reject(400, `Key valid, tetapi model ${GEMINI_MODEL} tidak tersedia untuk key ini.`);
    if (status === 429) throw reject(429, 'Kuota Gemini habis atau terlalu banyak permintaan. Coba lagi nanti.');
    console.error('Gagal menghubungi Gemini:', err?.message || err);
    throw reject(502, 'Tidak dapat menghubungi Gemini. Periksa koneksi internet server lalu coba lagi.');
  }
}

// Mencatat satu pemanggilan Gemini; kegagalan mencatat tidak boleh mengganggu koreksi
async function logUsage({ keyId = null, userId = null, model, usage = {}, ok = true, statusCode = null }) {
  try {
    await db.query(
      'INSERT INTO gemini_usage (key_id, user_id, model, prompt_tokens, output_tokens, total_tokens, ok, status_code) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [keyId, userId, model, usage.promptTokenCount || 0, usage.candidatesTokenCount || 0, usage.totalTokenCount || 0, ok ? 1 : 0, statusCode]
    );
  } catch (err) {
    console.error('Gagal mencatat pemakaian Gemini:', err.message);
  }
}

module.exports = { GEMINI_MODEL, getActiveKey, verifyKey, logUsage };
