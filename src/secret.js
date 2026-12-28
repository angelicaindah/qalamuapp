// Enkripsi AES-256-GCM untuk rahasia yang disimpan di database (mis. API key Gemini).
// Kunci diturunkan dari JWT_SECRET: bila JWT_SECRET diganti, key tersimpan tidak bisa dibuka lagi
// dan harus dimasukkan ulang lewat menu API Key Gemini.
const crypto = require('crypto');

const keyBytes = () => crypto.createHash('sha256').update(String(process.env.JWT_SECRET || '')).digest();

function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBytes(), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}

function decrypt(stored) {
  const [iv, tag, data] = String(stored).split('.').map((s) => Buffer.from(s, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyBytes(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

module.exports = { encrypt, decrypt };
