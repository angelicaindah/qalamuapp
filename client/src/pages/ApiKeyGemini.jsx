import { useEffect, useState } from 'react';
import { KeyRound, Trash2, Pencil, Check, X, Plug, Unplug, Loader2, Eye, EyeOff } from 'lucide-react';
import { api } from '../api/client';
import GeminiUsage from './GeminiUsage';
import { useAuth } from '../context/AuthContext';

const fmt = (d) => (d ? new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

export default function ApiKeyGemini() {
  const { user } = useAuth();
  const [status, setStatus] = useState(null);
  const [keys, setKeys] = useState([]);
  const [model, setModel] = useState('gemini-3.6-flash');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [form, setForm] = useState({ api_key: '' });
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState({ api_key: '' });

  const load = () =>
    api('/api/gemini-keys')
      .then((d) => { setKeys(d.keys); setModel(d.model); })
      .catch((e) => setErr(e.message));
  const loadStatus = () => api('/api/gemini/status').then(setStatus).catch(() => {});
  useEffect(() => { loadStatus(); load(); }, []);

  const run = async (id, fn, okMsg) => {
    setErr(''); setOk(''); setBusyId(id);
    try {
      await fn();
      if (okMsg) setOk(okMsg);
      return true;
    } catch (ex) {
      setErr(ex.message);
      return false;
    } finally {
      setBusyId(null);
      load();
      loadStatus();
    }
  };

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    const done = await run('new', () => api('/api/gemini-keys', { method: 'POST', body: form }), 'Terhubung ke Gemini. Key ini sekarang dipakai untuk Koreksi Tulisan akun ini.');
    setSaving(false);
    if (done) { setForm({ api_key: '' }); setShowKey(false); }
  };

  const startEdit = (k) => { setEditId(k.id); setEdit({ api_key: '' }); setErr(''); setOk(''); };

  const saveEdit = async (k) => {
    if (!edit.api_key.trim()) return setEditId(null);
    const body = { api_key: edit.api_key };
    if (await run(k.id, () => api(`/api/gemini-keys/${k.id}`, { method: 'PATCH', body }), 'Perubahan disimpan.')) setEditId(null);
  };

  const connect = (k) =>
    run(k.id, () => api(`/api/gemini-keys/${k.id}/connect`, { method: 'POST' }), 'Terhubung ke Gemini. Key ini sekarang dipakai untuk Koreksi Tulisan akun ini.');

  const disconnect = (k) =>
    run(k.id, () => api(`/api/gemini-keys/${k.id}`, { method: 'PATCH', body: { is_active: false } }), 'Koneksi diputus.');

  const remove = (k) => {
    if (!window.confirm(`Hapus API key ${k.key_hint}? Tindakan ini tidak bisa dibatalkan.`)) return;
    run(k.id, () => api(`/api/gemini-keys/${k.id}`, { method: 'DELETE' }), 'API key dihapus.');
  };

  const input = 'h-10 px-3 rounded-xl border border-[#DFD8C8] text-sm bg-cream text-navy w-full focus:outline-none focus:border-tealbrand-500';
  const hasActive = keys.some((k) => k.is_active);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-navy flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-tealbrand-600" /> API Key Gemini
        </h2>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700">
          Model: {model}
        </span>
      </div>

      {status && (
        <div className={`rounded-2xl border px-4 py-3 text-sm flex items-center gap-3 ${status.connected ? 'bg-tealbrand-50 border-tealbrand-100 text-tealbrand-700' : 'bg-white border-[#EAE3D5] text-slate-600'}`}>
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${status.connected ? 'bg-tealbrand-500' : 'bg-slate-300'}`} />
          <p>
            {status.source === 'user' && <><b>Terhubung dengan key Anda.</b> Koreksi Tulisan memakai AI sungguhan.</>}
            {status.source === 'env' && <><b>Terhubung ke Gemini</b> lewat konfigurasi server. Bila ingin pemakaian milik akun ini, tambah key Anda sendiri di bawah.</>}
            {status.source === 'mock' && <><b>Belum terhubung.</b> Tambah API key Anda di bawah.</>}
          </p>
        </div>
      )}

      <div className="space-y-5">
        <p className="text-xs text-slate-500">
          Masukkan API key lalu klik <b>Connect</b>. Key diperiksa ke Gemini; bila valid, langsung tersambung dan dipakai untuk Koreksi Tulisan akun ini (satu key aktif per akun). Key disimpan terenkripsi dan tidak pernah ditampilkan utuh. Setiap akun (admin/guru/siswa) memakai key masing-masing.
          {!hasActive && ' Saat ini belum ada key aktif untuk akun ini (tetap bisa memakai konfigurasi server bila ada). Tambah key Anda di bawah bila ingin pemakaian milik akun ini.'}
        </p>

        {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
        {ok && <p role="status" className="text-xs text-tealbrand-700">{ok}</p>}

        {user.role !== 'siswa' && (
          <details className="bg-white rounded-2xl border border-[#EAE3D5] px-4 py-3 text-sm text-slate-600">
            <summary className="cursor-pointer font-semibold text-tealbrand-700">Cara mendapatkan API key</summary>
            <ol className="list-decimal pl-5 mt-2 space-y-1">
              <li>Buka Google AI Studio, lalu masuk dengan akun Google.</li>
              <li>Klik <b>Create API key</b>.</li>
              <li>Salin key yang muncul.</li>
              <li>Tempel di bawah, lalu klik <b>Connect</b>.</li>
            </ol>
            <p className="mt-2 text-xs text-slate-500">Khusus usia 18+. Jangan bagikan key ke siapa pun.</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs font-semibold text-tealbrand-700 underline">
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Buka Google AI Studio</a>
              <a href="https://ai.google.dev/gemini-api/docs/api-key" target="_blank" rel="noreferrer">Dokumentasi resmi</a>
            </div>
          </details>
        )}

        <form onSubmit={create} className="bg-white rounded-3xl border border-[#EAE3D5] p-4 space-y-3">
          <p className="font-display text-sm font-bold text-navy flex items-center gap-1.5"><Plug className="w-4 h-4" /> Hubungkan API key baru</p>
          <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
            <label className="block">
              <span className="block text-[11px] font-semibold text-slate-500 mb-1">API key</span>
              <div className="relative">
                <input
                  className={`${input} pr-10`} placeholder="AIza..." required autoComplete="off" spellCheck={false}
                  type={showKey ? 'text' : 'password'}
                  value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                />
                <button type="button" onClick={() => setShowKey(!showKey)} aria-label={showKey ? 'Sembunyikan key' : 'Tampilkan key'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-navy">
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
            <label className="block">
              <span className="block text-[11px] font-semibold text-slate-500 mb-1">Model (otomatis)</span>
              <input className={`${input} font-mono text-xs bg-tealbrand-50 border-tealbrand-100 text-tealbrand-700 font-semibold`}
                value={model} readOnly tabIndex={-1} aria-label="Model Gemini (otomatis)" />
            </label>
          </div>
          <button type="submit" disabled={saving}
            className="h-10 px-5 rounded-xl bg-tealbrand-500 text-white text-sm font-semibold hover:bg-tealbrand-600 disabled:opacity-60 transition inline-flex items-center gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Menghubungkan...</> : <><Plug className="w-4 h-4" /> Connect</>}
          </button>
        </form>

        <div className="bg-white rounded-3xl border border-[#EAE3D5] overflow-hidden">
          {keys.length === 0 ? (
            <p className="p-6 text-sm text-slate-400 text-center">Belum ada API key untuk akun ini.</p>
          ) : (
            <div className="divide-y divide-[#F0EAE0]">
              {keys.map((k) => (
                <div key={k.id} className="p-4 hover:bg-cream/40 transition">
                  {editId === k.id ? (
                    <div className="space-y-2">
                      <div>
                        <input className={input} type="password" autoComplete="off" placeholder="Tempel API key baru (diperiksa ke Gemini sebelum disimpan)" required
                          value={edit.api_key} aria-label="API key baru" onChange={(e) => setEdit({ ...edit, api_key: e.target.value })} />
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => saveEdit(k)} disabled={busyId === k.id}
                          className="h-9 px-4 rounded-xl bg-tealbrand-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60">
                          <Check className="w-4 h-4" /> Simpan
                        </button>
                        <button type="button" onClick={() => setEditId(null)}
                          className="h-9 px-4 rounded-xl border border-[#DFD8C8] text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                          <X className="w-4 h-4" /> Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-navy truncate flex items-center gap-2">
                          <span className="font-mono">{k.key_hint}</span>
                          {k.is_active
                            ? <span className="px-2 py-0.5 rounded-full bg-tealbrand-50 text-tealbrand-700 text-[11px] font-semibold">Terhubung</span>
                            : <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold">Belum terhubung</span>}
                        </p>
                        <p className="text-xs text-slate-500">Model <span className="font-mono">{k.model || model}</span></p>
                        <p className="text-[11px] text-slate-400">Diperbarui {fmt(k.updated_at)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {k.is_active ? (
                          <button type="button" onClick={() => disconnect(k)} disabled={busyId === k.id}
                            className="h-9 px-3 rounded-xl border border-[#DFD8C8] text-xs font-semibold text-slate-600 disabled:opacity-60 inline-flex items-center gap-1.5">
                            <Unplug className="w-4 h-4" /> Putuskan</button>
                        ) : (
                          <button type="button" onClick={() => connect(k)} disabled={busyId === k.id}
                            className="h-9 px-3 rounded-xl bg-tealbrand-500 text-white text-xs font-semibold hover:bg-tealbrand-600 disabled:opacity-60 inline-flex items-center gap-1.5">
                            {busyId === k.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plug className="w-4 h-4" />} Connect</button>
                        )}
                        <button type="button" onClick={() => startEdit(k)} aria-label={`Ganti key ${k.key_hint}`} title="Ganti key"
                          className="p-2 rounded-xl text-slate-400 hover:text-navy hover:bg-cream transition"><Pencil className="w-4 h-4" /></button>
                        <button type="button" onClick={() => remove(k)} disabled={busyId === k.id} aria-label={`Hapus key ${k.key_hint}`} title="Hapus"
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition disabled:opacity-40"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <GeminiUsage />
    </div>
  );
}