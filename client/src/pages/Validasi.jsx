import { useEffect, useState } from 'react';
import { api, fetchProtectedImage } from '../api/client';
import DetailKoreksi from '../components/DetailKoreksi';

const DECISIONS = [
  { id: 'disetujui', label: 'Disetujui' },
  { id: 'revisi', label: 'Disetujui dengan revisi' },
  { id: 'ditolak', label: 'Ditolak' },
];
const SCORES = [
  { id: 'skor_baca', label: 'Ketepatan membaca tulisan' },
  { id: 'skor_koreksi', label: 'Ketepatan koreksi' },
  { id: 'skor_penjelasan', label: 'Ketepatan penjelasan' },
];
const SCALE = ['Tidak sesuai', 'Kurang sesuai', 'Sesuai', 'Sangat sesuai'];
const fmtDate = (d) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const box = 'bg-white rounded-2xl p-4 border border-[#EAE3D5]';
const field = 'w-full mt-1 p-3 rounded-xl border border-[#DFD8C8] bg-white text-sm text-navy';

function Review({ id, onBack, onSaved }) {
  const [data, setData] = useState(null);
  const [image, setImage] = useState('');
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let url = '';
    let alive = true;
    api(`/api/guru/reviews/${id}`)
      .then((d) => {
        if (!alive) return;
        const last = d.history[0] || {};
        setData(d);
        setForm({
          decision: last.decision || '', final_score: last.final_score ?? d.score, skor_baca: last.skor_baca || 0, skor_koreksi: last.skor_koreksi || 0,
          skor_penjelasan: last.skor_penjelasan || 0, final_text: last.final_text || '',
          missed: last.missed || '', notes: last.notes || '',
        });
      })
      .catch((e) => alive && setErr(e.message));
    fetchProtectedImage(`/api/guru/reviews/${id}/image`).then((u) => {
      url = u;
      if (alive) setImage(u || 'missing');
      else if (u) URL.revokeObjectURL(u);
    }).catch(() => alive && setImage('missing'));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setErr('');
    setSaving(true);
    try {
      await api(`/api/guru/reviews/${id}`, { method: 'POST', body: { ...form, final_score: form.final_score === '' ? null : Number(form.final_score) } });
      onSaved();
    } catch (ex) {
      setErr(ex.message);
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="text-sm font-semibold text-tealbrand-700 hover:underline">Kembali ke daftar</button>
      {err && !data && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {!data || !form ? (
        !err && <p className="text-sm text-slate-400">Memuat...</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="space-y-4">
            <div className={box}>
              <p className="font-display font-bold text-navy">{data.student_name}</p>
              <p className="text-xs text-slate-500 mb-3">Dikirim {fmtDate(data.created_at)}</p>
              {image === 'missing' ? (
                <p className="text-sm text-slate-500">Foto tulisan tidak ditemukan di server.</p>
              ) : image ? (
                <img src={image} alt="Tulisan asli siswa" className="w-full rounded-xl" />
              ) : (
                <p className="text-sm text-slate-400">Memuat foto...</p>
              )}
            </div>
            <div className={box}>
              <p className="font-display font-bold text-sm text-navy mb-2">Koreksi AI</p>
              {data.ai_model === 'mock' && (
                <p className="text-xs text-red-600 mb-2">Ini data contoh, bukan hasil AI. Jangan dipakai sebagai data penelitian.</p>
              )}
              <p className="text-sm font-bold text-navy mb-2">Skor AI: {data.score}</p>
              <DetailKoreksi data={data} />
            </div>
          </div>

          <div className={`${box} space-y-4`}>
            <p className="font-display font-bold text-navy">Penilaian guru</p>
            {SCORES.map((s) => (
              <label key={s.id} className="block text-xs font-semibold text-slate-600">
                {s.label}
                <select value={form[s.id]} onChange={(e) => set(s.id, Number(e.target.value))} className={field}>
                  <option value={0}>Pilih skor</option>
                  {SCALE.map((t, i) => <option key={t} value={i + 1}>{i + 1}. {t}</option>)}
                </select>
              </label>
            ))}
            <fieldset>
              <legend className="text-xs font-semibold text-slate-600 mb-1">Keputusan</legend>
              {DECISIONS.map((d) => (
                <label key={d.id} className="flex items-center gap-2 py-1 text-sm text-navy">
                  <input type="radio" name="decision" checked={form.decision === d.id} onChange={() => setForm((f) => ({ ...f, decision: d.id, final_score: d.id === 'disetujui' ? data.score : f.final_score }))} />
                  {d.label}
                </label>
              ))}
            </fieldset>
            <label className="block text-xs font-semibold text-slate-600">
              Nilai akhir untuk siswa (0-100)
              <input type="number" min="0" max="100" step="1" value={form.final_score}
                readOnly={form.decision === 'disetujui'}
                onChange={(e) => set('final_score', e.target.value)} className={field} />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Koreksi yang seharusnya {form.decision === 'disetujui' ? '(opsional)' : '(wajib bila direvisi atau ditolak)'}
              <textarea dir="auto" rows={3} value={form.final_text} onChange={(e) => set('final_text', e.target.value)} className={`${field} font-arabic text-lg`} />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Kesalahan yang terlewat atau keliru ditandai AI
              <textarea dir="auto" rows={2} value={form.missed} onChange={(e) => set('missed', e.target.value)} className={field} />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Catatan untuk siswa
              <textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} className={field} />
            </label>
            {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
            <button type="button" onClick={save} disabled={saving}
              className="w-full h-11 rounded-2xl bg-tealbrand-500 text-white text-sm font-semibold disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan penilaian'}
            </button>
            {data.history.length > 0 && (
              <div className="pt-3 border-t border-[#EAE3D5]">
                <p className="text-xs font-semibold text-slate-600 mb-1">Riwayat penilaian</p>
                {data.history.map((h) => (
                  <p key={h.id} className="text-xs text-slate-500">
                    {fmtDate(h.created_at)}, {h.guru_name || 'guru terhapus'}: {DECISIONS.find((d) => d.id === h.decision)?.label}
                    {' '}(nilai akhir {h.final_score ?? '-'}, skor {h.skor_baca}, {h.skor_koreksi}, {h.skor_penjelasan})
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Validasi() {
  const [status, setStatus] = useState('pending');
  const [rows, setRows] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (openId) return undefined;
    let alive = true;
    setRows(null);
    setErr('');
    api(`/api/guru/reviews?status=${status}`)
      .then((d) => alive && setRows(d))
      .catch((e) => alive && setErr(e.message));
    return () => { alive = false; };
  }, [status, openId]);

  if (openId) return <Review id={openId} onBack={() => setOpenId(null)} onSaved={() => setOpenId(null)} />;

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {[['pending', 'Menunggu validasi'], ['done', 'Sudah divalidasi']].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setStatus(id)} aria-pressed={status === id}
            className={`h-11 px-4 rounded-2xl text-xs font-semibold border ${
              status === id ? 'bg-tealbrand-500 text-white border-tealbrand-500' : 'bg-white text-slate-600 border-[#DFD8C8]'
            }`}>
            {label}
          </button>
        ))}
      </div>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {!rows ? (
        !err && <p className="text-sm text-slate-400">Memuat...</p>
      ) : rows.length ? (
        <>
          <p className="text-xs text-slate-500">{rows.length} tulisan</p>
          {rows.map((r) => (
            <button key={r.id} type="button" onClick={() => setOpenId(r.id)} className={`${box} w-full text-left hover:border-tealbrand-500`}>
              <p dir="rtl" className="font-arabic text-lg text-navy truncate">{r.corrected_text}</p>
              <p className="text-xs text-slate-500">
                {r.student_name}, {fmtDate(r.created_at)}
                {r.decision && `, ${DECISIONS.find((d) => d.id === r.decision)?.label}`}
                {r.ai_model === 'mock' && ', data contoh'}
              </p>
            </button>
          ))}
        </>
      ) : (
        <p className="text-sm text-slate-400 text-center py-10">
          {status === 'pending' ? 'Tidak ada tulisan yang menunggu validasi.' : 'Belum ada tulisan yang divalidasi.'}
        </p>
      )}
    </div>
  );
}