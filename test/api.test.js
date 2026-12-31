const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const mysql = require('mysql2/promise');
const http = require('node:http');

// Tes memakai database KHUSUS (bukan .env) dan folder upload sementara, agar data asli tidak tersentuh.
// Contoh: TEST_DATABASE_URL=mysql://root:sandi@localhost:3306/qalamu_test npm test
const TEST_DB = process.env.TEST_DATABASE_URL;
if (!TEST_DB) {
  console.error('TEST_DATABASE_URL belum diisi. Buat database kosong untuk tes lalu isi variabel ini.');
  process.exit(1);
}
const testPool = mysql.createPool({ uri: TEST_DB, charset: 'utf8mb4' });
const ADMIN_CODE = 'kode-admin-tes';
const GURU_CODE = 'kode-guru-tes';
const port = 3100 + Math.floor(Math.random() * 500);
const base = `http://localhost:${port}`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qalamu-test-'));
const runId = Date.now();
let server;

// PNG 1x1 piksel
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

async function call(p, { method = 'GET', token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;
  const res = await fetch(base + p, { method, headers, body });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, body: type.includes('json') ? await res.json() : await res.arrayBuffer() };
}

async function register(name) {
  const r = await call('/api/auth/register', {
    method: 'POST',
    json: { name, email: `${name}-${runId}@mail.com`, password: 'Rahasia123' },
  });
  assert.equal(r.status, 201);
  return r.body.token;
}

const photoForm = () => {
  const f = new FormData();
  f.append('image', new Blob([PNG], { type: 'image/png' }), 'tulisan.png');
  return f;
};

// Gemini palsu untuk tombol Connect: key yang mengandung "VALID" diterima, "KUOTA" -> 429, lainnya 400
let fakeGemini;
let fakeGeminiUrl;
before(async () => {
  fakeGemini = http.createServer((req, res) => {
    const k = String(req.headers['x-goog-api-key'] || '');
    const send = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (req.method === 'POST' && req.url.includes(':generateContent')) {
      req.resume();
      if (k.includes('RUSAK')) return send(500, { error: { code: 500, message: 'internal' } });
      const answer = {
        recognized_text: 'كتب', corrected_text: 'كَتَبَ', feedback: 'Bagus', score: 90,
        total_words: 1, correct_words: 0,
        mistakes: [{ wrong: 'كتب', correct: 'كَتَبَ', explanation: 'Tambahkan harakat', category: 'Harakat' }],
      };
      return send(200, {
        candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(answer) }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 20, totalTokenCount: 120 },
      });
    }
    if (!(req.method === 'GET' && req.url.includes('/models/gemini-3.6-flash'))) return send(404, { error: { code: 404, message: 'not found' } });
    if (k.includes('KUOTA')) return send(429, { error: { code: 429, message: 'quota' } });
    if (k.includes('VALID') || k.includes('RUSAK')) return send(200, { name: 'models/gemini-3.6-flash' });
    return send(400, { error: { code: 400, message: 'API key not valid', status: 'INVALID_ARGUMENT' } });
  });
  await new Promise((resolve) => fakeGemini.listen(0, '127.0.0.1', resolve));
  fakeGeminiUrl = `http://127.0.0.1:${fakeGemini.address().port}`;

  server = spawn(process.execPath, ['src/server.js'], {
    cwd: root,
    env: {
      ...process.env,
      PORT: String(port),
      JWT_SECRET: 'rahasia-untuk-tes',
      GEMINI_API_KEY: '',
      GOOGLE_API_KEY: '',
      ANTHROPIC_API_KEY: '',
      ALLOW_MOCK: 'true', // uji koreksi tanpa kunci API (mode contoh eksplisit)
      DATABASE_URL: TEST_DB,
      GEMINI_BASE_URL: fakeGeminiUrl,
      UPLOAD_DIR: path.join(tmp, 'uploads'),
      ADMIN_CODE,
      GURU_CODE,
      TRUST_PROXY: '1',
      REGISTER_LIMIT: '10000',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => String(d).includes('berjalan') && resolve());
    server.on('exit', (c) => reject(new Error('server berhenti, kode ' + c)));
  });
});

after(async () => {
  // Tunggu server benar-benar berhenti sebelum membersihkan folder sementara
  await new Promise((resolve) => {
    server.once('exit', resolve);
    server.kill();
  });
  await testPool.end();
  await new Promise((resolve) => fakeGemini.close(resolve));
  try {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    // folder sementara di Temp; gagal dibersihkan tidak boleh menggagalkan tes
  }
});

test('registrasi menolak email tidak valid tanpa membocorkan error internal', async () => {
  const a = await call('/api/auth/register', { method: 'POST', json: { name: 'X', email: 'bukan-email', password: 'Rahasia123' } });
  assert.equal(a.status, 400);
  const b = await call('/api/auth/register', { method: 'POST', json: { name: 'X', email: 12345, password: 'Rahasia123' } });
  assert.equal(b.status, 400);
  assert.ok(!/toLowerCase/.test(b.body.message));
});

test('username dibatasi polanya dan unik tanpa peduli huruf besar/kecil', async () => {
  const t1 = await register('user1');
  const t2 = await register('user2');
  const bad = await call('/api/profile', { method: 'PUT', token: t1, json: { username: 'a b', gender: 'perempuan' } });
  assert.equal(bad.status, 400);
  const blank = await call('/api/profile', { method: 'PUT', token: t1, json: { username: '   ', gender: 'perempuan' } });
  assert.equal(blank.status, 400);
  const ok = await call('/api/profile', { method: 'PUT', token: t1, json: { username: `Ali_${runId}`, gender: 'perempuan' } });
  assert.equal(ok.status, 200);
  const dup = await call('/api/profile', { method: 'PUT', token: t2, json: { username: `ali_${runId}`, gender: 'laki-laki' } });
  assert.equal(dup.status, 409);
});

test('alamat /api yang tidak ada menjawab 404, JSON rusak menjawab 400 tanpa bocor', async () => {
  assert.equal((await call('/api/tidak-ada')).status, 404);
  const res = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{rusak' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).message, 'Format JSON tidak valid');
});

test('pengingat harian tersedia', async () => {
  const t = await register('user3');
  const r = await call('/api/reminder/today', { token: t });
  assert.equal(r.status, 200);
  assert.ok(r.body.arabic && r.body.translation);
});

test('foto: hanya pemilik yang bisa membuka, nama file acak, dihapus bersama riwayat', async () => {
  const a = await register('pemilik');
  const b = await register('oranglain');

  const up = await call('/api/corrections', { method: 'POST', token: a, form: photoForm() });
  assert.equal(up.status, 201);
  assert.ok(up.body.score >= 0 && up.body.score <= 100);
  // rincian hasil koreksi (layar Hasil Koreksi)
  assert.equal(up.body.total_words, 5);
  assert.equal(up.body.correct_words, 4);
  assert.equal(up.body.mistakes.length, 1);
  assert.equal(up.body.mistakes[0].category, 'Harakat');
  const id = up.body.id;
  const imgPath = `/api/corrections/${id}/image`;
  assert.equal(up.body.image_url, imgPath);

  const detail = await call(`/api/corrections/${id}`, { token: a });
  assert.equal(detail.body.mistakes[0].category, 'Harakat'); // dibaca kembali sebagai array
  const list = await call('/api/corrections', { token: a });
  assert.equal(list.body[0].total_words, 5);
  assert.ok(Array.isArray(list.body[0].mistakes));
  const stored = path.join(tmp, 'uploads', detail.body.image_path);
  assert.match(detail.body.image_path, /^[0-9a-f-]{36}\.png$/);
  assert.ok(fs.existsSync(stored));

  assert.equal((await call(imgPath)).status, 401);                 // tanpa token
  assert.equal((await call(imgPath, { token: b })).status, 404);   // pengguna lain
  assert.equal((await call(`/api/corrections/${id}`, { token: b })).status, 404);
  assert.equal((await call(imgPath, { token: a })).status, 200);   // pemilik
  assert.equal((await call(`/uploads/${detail.body.image_path}`)).status, 404); // tidak lagi statis

  assert.equal((await call(`/api/corrections/${id}`, { method: 'DELETE', token: a })).status, 200);
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(!fs.existsSync(stored), 'file foto harus ikut terhapus');
  assert.equal((await call(imgPath, { token: a })).status, 404);
});

test('upload menolak tipe file selain gambar dengan pesan yang aman', async () => {
  const t = await register('uploader');
  const f = new FormData();
  f.append('image', new Blob(['halo'], { type: 'text/plain' }), 'a.txt');
  const r = await call('/api/corrections', { method: 'POST', token: t, form: f });
  assert.equal(r.status, 400);
  assert.equal(r.body.message, 'Hanya JPG, PNG, atau WEBP');
});

test('login dibatasi setelah 10 percobaan gagal', async () => {
  await register('target');
  const statuses = [];
  for (let i = 0; i < 12; i++) {
    const r = await call('/api/auth/login', { method: 'POST', json: { email: `target-${runId}@mail.com`, password: 'salah-salah' } });
    statuses.push(r.status);
  }
  assert.ok(statuses.slice(0, 10).every((s) => s === 401));
  assert.ok(statuses.slice(10).every((s) => s === 429));
});

test('laporan peningkatan: kosong untuk pengguna baru, terisi setelah koreksi, terpisah antar pengguna', async () => {
  const a = await register('laporan1');
  const b = await register('laporan2');

  const kosong = await call('/api/report', { token: a });
  assert.equal(kosong.status, 200);
  assert.equal(kosong.body.average_score, null);
  assert.deepEqual(kosong.body.categories.map((c) => c.name), ['Harakat', 'Bentuk Huruf', 'Sambung Huruf', 'Ejaan']);
  assert.ok(kosong.body.categories.every((c) => c.score === null));

  assert.equal((await call('/api/corrections', { method: 'POST', token: a, form: photoForm() })).status, 201);
  const isi = await call('/api/report', { token: a });
  assert.equal(isi.body.average_score, 80);
  assert.equal(isi.body.total_corrections, 1);
  const byName = Object.fromEntries(isi.body.categories.map((c) => [c.name, c.score]));
  assert.equal(byName['Harakat'], 80);   // 1 kesalahan dari 5 kata
  assert.equal(byName['Ejaan'], 100);

  assert.equal((await call('/api/report', { token: b })).body.average_score, null); // pengguna lain tidak ikut
  assert.equal((await call('/api/report')).status, 401);                            // wajib login
});

test('normalizeResult memvalidasi rincian kata dan kesalahan dari AI', () => {
  const { normalizeResult } = require('../src/services/correction');
  const base = { recognized_text: 'a', corrected_text: 'b', feedback: 'c', score: 90, total_words: 4, correct_words: 3 };
  const ok = normalizeResult({ ...base, correct_words: 9, mistakes: [{ wrong: 'x', correct: 'y', explanation: 'z', category: 'bentuk huruf' }, { wrong: 'p', correct: 'q', explanation: 'r', category: 'tidak dikenal' }] });
  assert.equal(ok.correct_words, 4);                       // dibatasi total_words
  assert.equal(ok.mistakes[0].category, 'Bentuk Huruf');   // cocok tanpa peduli huruf besar/kecil
  assert.equal(ok.mistakes[1].category, 'Ejaan');          // kategori asing -> Ejaan
  assert.throws(() => normalizeResult({ ...base, mistakes: 'bukan array' }));
  assert.throws(() => normalizeResult({ ...base, mistakes: [{ wrong: 'x' }] }));
  assert.throws(() => normalizeResult({ ...base, total_words: -1, mistakes: [] }));
  assert.throws(() => normalizeResult({ recognized_text: 'a', corrected_text: 'b', feedback: 'c', score: 5, mistakes: [] }));
});

test('kata sandi baru wajib minimal 8 karakter, ada 1 huruf besar dan 1 angka', async () => {
  const daftar = (password, i) => call('/api/auth/register', { method: 'POST', json: { name: 'S', email: `sandi-${runId}-${i}@mail.com`, password } });
  for (const [i, lemah] of ['Ab1', 'abcdefg1', 'ABCDEFGH', 'Abcdefgh', 'abcdefgh1', '12345678'].entries()) {
    const r = await daftar(lemah, i);
    assert.equal(r.status, 400, `harus ditolak: ${lemah}`);
    assert.match(r.body.message, /minimal 8 karakter/);
  }
  assert.equal((await daftar('Abcdefg1', 90)).status, 201);   // tepat 8 karakter, memenuhi aturan
  assert.equal((await daftar('sandi-Panjang-2026', 91)).status, 201);
});
// ====================================================================================
// Tes regresi untuk perbaikan bug (analisis keamanan & kestabilan)
// ====================================================================================
const withRole = async (name, role) => {
  const r = await call('/api/auth/register', {
    method: 'POST',
    json: { name, email: `${name}-${runId}@mail.com`, password: 'Rahasia123', role, admin_code: role === 'admin' ? ADMIN_CODE : GURU_CODE },
  });
  assert.equal(r.status, 201, `daftar ${role}`);
  return { token: r.body.token, id: r.body.user.id };
};
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypmp42'), Buffer.alloc(40)]);
const videoForm = (title) => {
  const f = new FormData();
  f.append('title', title);
  f.append('video', new Blob([MP4], { type: 'video/mp4' }), 'a.mp4');
  return f;
};

test('ID tidak valid atau terlalu besar menjawab 404, bukan 500', async () => {
  const admin = await withRole('adm-id', 'admin');
  const siswa = await register('siswa-id');
  for (const bad of ['abc', '99999999999', '-1', '1.5']) {
    assert.equal((await call(`/api/corrections/${bad}`, { token: siswa })).status, 404, `corrections/${bad}`);
    assert.equal((await call(`/api/corrections/${bad}/image`, { token: siswa })).status, 404);
    assert.equal((await call(`/api/videos/${bad}/play-token`, { method: 'POST', token: siswa })).status, 404);
    assert.equal((await call(`/api/admin/users/${bad}/role`, { method: 'PATCH', token: admin.token, json: { role: 'guru' } })).status, 404);
    assert.equal((await call(`/api/admin/users/${bad}`, { method: 'DELETE', token: admin.token })).status, 404);
    assert.equal((await call(`/api/guru/students/${bad}/corrections`, { token: admin.token })).status, 404);
  }
});

test('admin: pengguna tak ada -> 404, tidak bisa ubah/hapus diri sendiri', async () => {
  const admin = await withRole('adm-self', 'admin');
  assert.equal((await call('/api/admin/users/999999999/role', { method: 'PATCH', token: admin.token, json: { role: 'guru' } })).status, 404);
  assert.equal((await call('/api/admin/users/999999999', { method: 'DELETE', token: admin.token })).status, 404);
  const demote = await call(`/api/admin/users/${admin.id}/role`, { method: 'PATCH', token: admin.token, json: { role: 'siswa' } });
  assert.equal(demote.status, 400);
  assert.equal((await call(`/api/admin/users/${admin.id}`, { method: 'DELETE', token: admin.token })).status, 400);
  assert.equal((await call('/api/admin/users', { token: admin.token })).status, 200); // masih admin
  const siswa = await register('bukan-admin');
  assert.equal((await call('/api/admin/users', { token: siswa })).status, 403);
});

test('akun yang dihapus langsung kehilangan akses dan fotonya ikut terhapus dari disk', async () => {
  const admin = await withRole('adm-del', 'admin');
  const reg = await call('/api/auth/register', { method: 'POST', json: { name: 'Hapus', email: `hapus-${runId}@mail.com`, password: 'Rahasia123' } });
  const tok = reg.body.token;
  const up = await call('/api/corrections', { method: 'POST', token: tok, form: photoForm() });
  assert.equal(up.status, 201);
  const row = await call(`/api/corrections/${up.body.id}`, { token: tok });
  const stored = path.join(tmp, 'uploads', row.body.image_path);
  assert.ok(fs.existsSync(stored));

  assert.equal((await call(`/api/admin/users/${reg.body.user.id}`, { method: 'DELETE', token: admin.token })).status, 200);
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(!fs.existsSync(stored), 'foto milik akun yang dihapus harus ikut terhapus');
  // Token lama (masih berlaku 7 hari) tidak boleh dipakai lagi: sebelumnya menghasilkan 201/500
  assert.equal((await call('/api/me', { token: tok })).status, 401);
  assert.equal((await call('/api/corrections', { method: 'POST', token: tok, form: photoForm() })).status, 401);
  assert.equal((await call('/api/lessons/1/quiz', { method: 'POST', token: tok, json: { answers: Array(10).fill(0) } })).status, 401);
});

test('pendaftaran guru/admin wajib kode rahasia dari server', async () => {
  const reg = (role, code) => call('/api/auth/register', {
    method: 'POST',
    json: { name: 'R', email: `role-${role}-${code}-${Math.random()}@mail.com`, password: 'Rahasia123', role, admin_code: code },
  });
  assert.equal((await reg('guru', undefined)).status, 403);
  assert.equal((await reg('guru', 'salah')).status, 403);
  assert.equal((await reg('admin', GURU_CODE)).status, 403);
  assert.equal((await reg('guru', GURU_CODE)).status, 201);
});

test('guru hanya bisa membuka riwayat milik siswa', async () => {
  const guru = await withRole('guru-baca', 'guru');
  const admin = await withRole('adm-baca', 'admin');
  const siswa = await call('/api/auth/register', { method: 'POST', json: { name: 'S', email: `sis-baca-${runId}@mail.com`, password: 'Rahasia123' } });
  await call('/api/corrections', { method: 'POST', token: siswa.body.token, form: photoForm() });
  assert.equal((await call(`/api/guru/students/${siswa.body.user.id}/corrections`, { token: guru.token })).status, 200);
  assert.equal((await call(`/api/guru/students/${admin.id}/corrections`, { token: guru.token })).status, 404);
  assert.equal((await call(`/api/guru/students/${guru.id}/corrections`, { token: guru.token })).status, 404);
  assert.equal((await call('/api/guru/students', { token: siswa.body.token })).status, 403);
});

test('batas login tetap berlaku walau penyerang mengganti-ganti IP (X-Forwarded-For)', async () => {
  await register('spoof');
  const statuses = [];
  for (let i = 0; i < 13; i++) {
    const res = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.9.8.${i}` },
      body: JSON.stringify({ email: `spoof-${runId}@mail.com`, password: 'salah-salah' }),
    });
    statuses.push(res.status);
  }
  assert.ok(statuses.slice(0, 10).every((s) => s === 401));
  assert.ok(statuses.slice(10).every((s) => s === 429), `diterima: ${statuses}`);
});

test('dua orang memilih username yang sama bersamaan: satu 200, satu 409 (bukan 500)', async () => {
  const [a, b] = [await register('balap1'), await register('balap2')];
  const un = `balap${runId}`;
  const rs = await Promise.all([a, b].map((t) => call('/api/profile', { method: 'PUT', token: t, json: { username: un, gender: 'laki-laki' } })));
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call('/api/profile', { method: 'PUT', token: a, json: { username: 'ab', gender: 'laki-laki' } })).status, 400);
});

test('kata sandi lebih dari 72 byte ditolak; login memakai email tanpa peduli huruf besar', async () => {
  const r = await call('/api/auth/register', { method: 'POST', json: { name: 'P', email: `panjang-${runId}@mail.com`, password: 'A1' + 'x'.repeat(80) } });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /maksimal 72/);
  await register('huruf');
  // IP berbeda: IP 127.0.0.1 sudah habis jatahnya oleh tes brute-force sebelumnya
  const l = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.7.7.7' },
    body: JSON.stringify({ email: `HURUF-${runId}@MAIL.com`, password: 'Rahasia123' }),
  });
  assert.equal(l.status, 200);
});

test('foto: isi berkas harus gambar sungguhan walau diberi label image/png', async () => {
  const t = await register('palsu');
  const f = new FormData();
  f.append('image', new Blob(['ini bukan gambar'], { type: 'image/png' }), 'palsu.png');
  const r = await call('/api/corrections', { method: 'POST', token: t, form: f });
  assert.equal(r.status, 400);
  assert.match(r.body.message, /bukan gambar/);
});

test('video: token putar singkat hanya berlaku untuk satu video; token login tidak boleh di URL', async () => {
  const guru = await withRole('guru-vid', 'guru');
  const siswa = await register('siswa-vid');
  assert.equal((await call('/api/videos', { method: 'POST', token: siswa, form: videoForm('x') })).status, 403);
  const v1 = await call('/api/videos', { method: 'POST', token: guru.token, form: videoForm('Video 1') });
  const v2 = await call('/api/videos', { method: 'POST', token: guru.token, form: videoForm('Video 2') });
  assert.equal(v1.status, 201);
  assert.equal(v2.status, 201);

  const pt = await call(`/api/videos/${v1.body.id}/play-token`, { method: 'POST', token: siswa });
  assert.equal(pt.status, 200);
  const ok = await call(`/api/videos/${v1.body.id}/file?t=${pt.body.token}`);
  assert.equal(ok.status, 200);
  assert.equal((await call(`/api/videos/${v2.body.id}/file?t=${pt.body.token}`)).status, 401);   // video lain
  assert.equal((await call(`/api/videos/${v1.body.id}/file?t=${siswa}`)).status, 401);           // token login di URL
  assert.equal((await call('/api/me', { token: pt.body.token })).status, 401);                    // token putar != token login
  assert.equal((await call(`/api/videos/${v1.body.id}/file`, { token: siswa })).status, 200);     // header Bearer tetap bisa

  // video palsu bukan MP4 ditolak
  const f = new FormData();
  f.append('title', 'Palsu');
  f.append('video', new Blob(['bukan video'], { type: 'video/mp4' }), 'a.mp4');
  assert.equal((await call('/api/videos', { method: 'POST', token: guru.token, form: f })).status, 400);
});

test('laporan tidak error walau data mistakes rusak atau berisi kunci aneh', async () => {
  const reg = await call('/api/auth/register', { method: 'POST', json: { name: 'L', email: `rusak-${runId}@mail.com`, password: 'Rahasia123' } });
  const uid = reg.body.user.id;
  for (const m of ['[null]', '{"a":1}', 'bukan json', '[{"category":"constructor"},{"category":"__proto__"},{"category":"Harakat"}]'])
    await testPool.query(
      'INSERT INTO corrections (user_id, image_path, score, total_words, correct_words, mistakes) VALUES (?,?,50,10,5,?)',
      [uid, 'x.png', m]
    );
  const r = await call('/api/report', { token: reg.body.token });
  assert.equal(r.status, 200);
  assert.ok(r.body.categories.every((c) => Number.isFinite(c.score)));
});

test('kuis dinilai di server dan tidak membocorkan kunci jawaban', async () => {
  const t = await register('kuis');
  const lesson = await call('/api/lessons/1', { token: t });
  assert.equal(lesson.status, 200);
  assert.ok(lesson.body.questions.every((q) => !('answer' in q) && !('explain' in q)));
  assert.equal((await call('/api/lessons/1/quiz', { method: 'POST', token: t, json: { answers: [0] } })).status, 400);
  const r = await call('/api/lessons/1/quiz', { method: 'POST', token: t, json: { answers: Array(10).fill(null) } });
  assert.equal(r.status, 201);
  assert.equal(r.body.score, 0);
  assert.equal((await call('/api/lessons/abc', { token: t })).status, 404);
});

test('API key Gemini per pengguna: CRUD sendiri, key tidak saling mengakses', async () => {
  const admin = await withRole('apikey-admin', 'admin');
  const guru = await withRole('apikey-guru', 'guru');
  const siswa = (await withRole('apikey-siswa', 'siswa')).token;
  const url = '/api/gemini-keys';
  const K1 = 'AIzaVALID-admin-1234567890abcd';
  const K2 = 'AIzaVALID-guru-1234567890wxyz';
  const K3 = 'AIzaVALID-siswa-1234567890qrst';
  const K4 = 'AIzaVALID-guru2-1234567890uvwx';
  const K5 = 'AIzaVALID-guru5-1234567890zzaa';

  const list = (token) => call(url, { token });
  const post = (token, json, p = url) => call(p, { method: 'POST', token, json });
  const patch = (token, id, json) => call(`${url}/${id}`, { method: 'PATCH', token, json });

  // Semua peran bisa memakai CRUD milik sendiri; tanpa token ditolak
  assert.equal((await call(url)).status, 401);
  for (const u of [admin, guru, { token: siswa }]) {
    const r = await list(u.token);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.keys, []);
    assert.equal(r.body.model, 'gemini-3.6-flash');
  }

  // Validasi input per akun
  for (const u of [admin, guru, { token: siswa }]) {
    assert.equal((await post(u.token, { api_key: '' })).status, 400);
    assert.equal((await post(u.token, {})).status, 400);
    assert.equal((await post(u.token, { api_key: 'pendek' })).status, 400);
    assert.equal((await post(u.token, { api_key: 'ada spasi di dalam VALID key yang panjang' })).status, 400);
  }

  // Key ditolak/kuota tidak disimpan; tidak ada key lain yang ikut berubah
  const beforeGuru = (await list(guru.token)).body.keys.length;
  assert.equal((await post(guru.token, { api_key: 'AIzaSALAH-key-1234567890abcd' })).status, 400);
  assert.equal((await post(guru.token, { api_key: 'AIzaKUOTA-key-1234567890abcd' })).status, 429);
  assert.equal((await list(guru.token)).body.keys.length, beforeGuru);

  // Masing-masing menambah key sendiri; yang lain tidak terlihat
  const a = await post(admin.token, { api_key: K1 });
  const g = await post(guru.token, { api_key: K2 });
  const s = await post(siswa, { api_key: K3 });
  assert.equal(a.status, 201); assert.equal(g.status, 201); assert.equal(s.status, 201);
  assert.equal(a.body.model, 'gemini-3.6-flash');
  assert.equal(g.body.model, 'gemini-3.6-flash');
  assert.equal(s.body.model, 'gemini-3.6-flash');
  for (const [u, k] of [[admin, a], [guru, g], [{ token: siswa }, s]]) {
    const l = (await list(u.token)).body;
    assert.equal(l.keys.length, 1);
    assert.equal(l.keys[0].id, k.body.id);
    assert.equal(l.keys[0].is_active, true);

    assert.ok(!JSON.stringify(l).includes('AIza'));
  }
  assert.equal((await list(admin.token)).body.keys.find((k) => k.id === a.body.id).key_hint, `••••${K1.slice(-4)}`);
  assert.equal((await list(guru.token)).body.keys.find((k) => k.id === g.body.id).key_hint, `••••${K2.slice(-4)}`);
  assert.equal((await list(siswa)).body.keys.find((k) => k.id === s.body.id).key_hint, `••••${K3.slice(-4)}`);

  // Key disimpan terenkripsi dan milik pemiliknya
  const [[row]] = await testPool.query('SELECT api_key_enc, user_id FROM gemini_keys WHERE id = ?', [g.body.id]);
  assert.ok(!row.api_key_enc.includes(K2));
  assert.equal(row.user_id, guru.id);

  // Admin tidak bisa menyentuh key guru/siswa, dan sebaliknya
  assert.equal((await patch(admin.token, g.body.id, { api_key: K1 })).status, 404);
  assert.equal((await call(`${url}/${g.body.id}`, { method: 'DELETE', token: admin.token })).status, 404);
  assert.equal((await call(`${url}/${g.body.id}/connect`, { method: 'POST', token: admin.token })).status, 404);
  assert.equal((await patch(guru.token, a.body.id, { api_key: K2 })).status, 404);
  assert.equal((await call(`${url}/${a.body.id}`, { method: 'DELETE', token: guru.token })).status, 404);
  assert.equal((await call(`${url}/${a.body.id}`, { method: 'DELETE', token: siswa })).status, 404);
  assert.equal((await call(`${url}/999999999/connect`, { method: 'POST', token: guru.token })).status, 404);

  // Key kedua untuk guru: yang lama otomatis tidak aktif, yang baru aktif
  const g2 = await post(guru.token, { api_key: K4 });
  assert.equal(g2.status, 201);
  let l = (await list(guru.token)).body;
  assert.equal(l.keys.length, 2);
  assert.equal(l.keys.filter((k) => k.is_active).length, 1);
  assert.equal(l.keys.find((k) => k.id === g.body.id).is_active, false);
  assert.equal(l.keys.find((k) => k.id === g2.body.id).is_active, true);

  // Connect key lama, lalu putuskan; ganti key guru dengan key valid
  const re = await call(`${url}/${g.body.id}/connect`, { method: 'POST', token: guru.token });
  assert.equal(re.status, 200);
  assert.equal(re.body.is_active, true);
  assert.equal((await list(guru.token)).body.keys.find((k) => k.id === g2.body.id).is_active, false);
  const off = await patch(guru.token, g.body.id, { is_active: false });
  assert.equal(off.body.is_active, false);
  const upd = await patch(guru.token, g.body.id, { api_key: K5 });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.key_hint, `••••${K5.slice(-4)}`);
  assert.equal((await patch(guru.token, g.body.id, { api_key: 'AIzaSALAH-key-1234567890abcd' })).status, 400);
  assert.equal((await patch(guru.token, g.body.id, { api_key: 'x' })).status, 400);
  assert.equal((await list(guru.token)).body.keys.find((k) => k.id === g.body.id).key_hint, `••••${K5.slice(-4)}`);
  const re2 = await call(`${url}/${g.body.id}/connect`, { method: 'POST', token: guru.token });
  assert.equal(re2.status, 200);
  assert.equal(re2.body.is_active, true);
  assert.equal((await list(guru.token)).body.keys.find((k) => k.id === g2.body.id).is_active, false);

  // Hapus key guru: key lain tidak terpengaruh; hapus ganda 404
  assert.equal((await call(`${url}/${g.body.id}`, { method: 'DELETE', token: guru.token })).status, 200);
  assert.equal((await call(`${url}/${g.body.id}`, { method: 'DELETE', token: guru.token })).status, 404);
  l = (await list(guru.token)).body;
  assert.equal(l.keys.length, 1);
  assert.equal(l.keys[0].id, g2.body.id);
  assert.equal(l.keys[0].is_active, false);
  assert.equal((await list(admin.token)).body.keys.length, 1);
  assert.equal((await list(siswa)).body.keys.length, 1);
  assert.equal((await list(guru.token)).body.keys.find((k) => k.id === g2.body.id).is_active, false);

  // Key sisa guru bisa disambung lagi
  const re3 = await call(`${url}/${g2.body.id}/connect`, { method: 'POST', token: guru.token });
  assert.equal(re3.status, 200);
  assert.equal(re3.body.is_active, true);
});

test('pemakaian Gemini memakai key milik akun yang mengkoreksi', async () => {
  const admin = await withRole('adminusage2', 'admin');
  const guru = await withRole('guruusage2', 'guru');
  const siswa = await withRole('siswausage2', 'siswa');
  const J = (token, json, method = 'POST', p = '/api/gemini-keys') => call(p, { method, token, json });
  const usage = (token) => call('/api/gemini/usage?days=7', { token });

  // Semua peran boleh melihat; tanpa token ditolak
  assert.equal((await call('/api/gemini/status')).status, 401);
  assert.equal((await call('/api/gemini/usage')).status, 401);
  for (const u of [admin, guru, { token: siswa.token }]) {
    const st = await call('/api/gemini/status', { token: u.token });
    assert.equal(st.status, 200);
    assert.equal(st.body.model, 'gemini-3.6-flash');
    assert.ok(!JSON.stringify(st.body).includes('AIza'));
  }
  const base = (await usage(siswa.token)).body;
  assert.equal(base.series.length, 7);

  // Siswa menambah key miliknya; status per pengguna jadi 'user'
  const k = await J(siswa.token, { api_key: 'AIzaVALID-usage-1234567890abcd' });
  assert.equal(k.status, 201);
  const st = await call('/api/gemini/status', { token: siswa.token });
  assert.deepEqual([st.body.connected, st.body.source], [true, 'user']);
  assert.equal(st.body.key_hint, k.body.key_hint);

  try {
    // Koreksi memakai Gemini (palsu) -> tercatat sukses beserta token dan pemilik key
    const ok = await call('/api/corrections', { method: 'POST', token: siswa.token, form: photoForm() });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.score, 90);
    const [[row]] = await testPool.query(
      'SELECT key_id, user_id, ok, total_tokens FROM gemini_usage ORDER BY id DESC LIMIT 1'
    );
    assert.equal(row.key_id, k.body.id);
    assert.equal(row.user_id, siswa.id);
    assert.equal(row.ok, 1);
    assert.equal(row.total_tokens, 120);

    const after = (await usage(guru.token)).body;
    assert.equal(after.totals.requests, base.totals.requests + 1);
    assert.equal(after.totals.tokens, base.totals.tokens + 120);
    assert.equal(after.totals.errors, base.totals.errors);
    assert.equal(after.series.at(-1).requests, base.series.at(-1).requests + 1);

    // Key siswa tiba-tiba gagal (500 dari Gemini) -> tercatat gagal, pesan aman
    const swap = await J(siswa.token, { api_key: 'AIzaRUSAK-1234567890abcdefgh' }, 'PATCH', `/api/gemini-keys/${k.body.id}`);
    assert.equal(swap.status, 200);
    assert.ok(!JSON.stringify(swap.body).includes('AIza'));
    const fail = await call('/api/corrections', { method: 'POST', token: siswa.token, form: photoForm() });
    assert.equal(fail.status, 502);
    assert.match(fail.body.message, /Gemini|error|Coba lagi/i);
    const end = (await usage(admin.token)).body;
    assert.equal(end.totals.requests, base.totals.requests + 2);
    assert.equal(end.totals.errors, base.totals.errors + 1);
    assert.ok(!JSON.stringify(end).includes('AIza'));
  } finally {
    await call(`/api/gemini-keys/${k.body.id}`, { method: 'DELETE', token: siswa.token });
  }
});

test('expert judgement: hanya guru yang menilai, hasil AI utuh, riwayat terkunci', async () => {
  const siswa = await register('dinilai');
  const reg = await call('/api/auth/register', {
    method: 'POST',
    json: { name: 'Guru Uji', email: `guruuji-${runId}@mail.com`, password: 'Rahasia123', role: 'guru', admin_code: GURU_CODE },
  });
  assert.equal(reg.status, 201, JSON.stringify(reg.body));
  const guru = reg.body.token;
  const up = await call('/api/corrections', { method: 'POST', token: siswa, form: photoForm() });
  const url = `/api/guru/reviews/${up.body.id}`;
  const nilai = { decision: 'revisi', skor_baca: 4, skor_koreksi: 2, skor_penjelasan: 3, final_text: 'ذَهَبَ' };

  assert.equal((await call(url, { token: siswa })).status, 403);
  assert.equal((await call(url, { method: 'POST', token: siswa, json: nilai })).status, 403);
  assert.equal((await call(`${url}/image`, { token: guru })).status, 200);
  assert.equal((await call(url, { method: 'POST', token: guru, json: { ...nilai, skor_baca: 5 } })).status, 400);
  assert.equal((await call(url, { method: 'POST', token: guru, json: { ...nilai, final_text: '' } })).status, 400);
  assert.equal((await call(url, { method: 'POST', token: guru, json: nilai })).status, 201);

  const mine = await call(`/api/corrections/${up.body.id}`, { token: siswa });
  assert.equal(mine.body.validation.decision, 'revisi');
  assert.equal(mine.body.corrected_text, up.body.corrected_text);
  assert.equal((await call(`/api/corrections/${up.body.id}`, { method: 'DELETE', token: siswa })).status, 409);
  const done = await call('/api/guru/reviews?status=done', { token: guru });
  assert.ok(done.body.some((r) => r.id === up.body.id));
});
