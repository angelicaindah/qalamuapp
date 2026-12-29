import { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../api/client';
import KartuNilai from '../components/KartuNilai';
import DetailKoreksi from '../components/DetailKoreksi';
import StatusValidasi from '../components/StatusValidasi';
import { useAuth } from '../context/AuthContext';

const SORTS = [
  { id: 'newest', label: 'Terbaru ke Terlama' },
  { id: 'oldest', label: 'Terlama ke Terbaru' },
  { id: 'high', label: 'Nilai Tertinggi ke Terendah' },
  { id: 'low', label: 'Nilai Terendah ke Tertinggi' },
];
const TYPES = [
  { id: 'all', label: 'Semua' },
  { id: 'koreksi', label: 'Koreksi Tulisan' },
  { id: 'kuis', label: 'Kuis Materi' },
];

const stamp = (d) => new Date(d).getTime() || 0;
const fmtDate = (d) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export default function Riwayat() {
  const { user } = useAuth();
  const [corrections, setCorrections] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [sort, setSort] = useState('newest');
  const [type, setType] = useState('all');
  const [err, setErr] = useState('');
  const [openKey, setOpenKey] = useState(null); // riwayat koreksi yang sedang dibuka rinciannya

  const load = () => {
    api('/api/corrections').then(setCorrections).catch((e) => setErr(`Riwayat koreksi gagal dimuat: ${e.message}`));
    api('/api/lessons/results').then(setQuizzes).catch((e) => setErr(`Riwayat kuis gagal dimuat: ${e.message}`));
  };
  useEffect(() => { load(); }, []);

  const items = useMemo(() => {
    const list = [
      ...corrections.map((r) => ({ key: `k${r.id}`, kind: 'koreksi', id: r.id, score: r.score, created_at: r.created_at, corrected_text: r.corrected_text, detail: r })),
      ...quizzes.map((r) => ({ key: `q${r.id}`, kind: 'kuis', id: r.id, score: r.score, created_at: r.created_at, title: r.chapter_title, correct: r.correct, total: r.total })),
    ].filter((r) => type === 'all' || r.kind === type);

    const byTime = (a, b) => stamp(b.created_at) - stamp(a.created_at) || b.id - a.id;
    const sc = (r) => (Number.isFinite(r.score) ? r.score : -1);
    const sorters = {
      newest: byTime,
      oldest: (a, b) => -byTime(a, b),
      high: (a, b) => sc(b) - sc(a) || byTime(a, b),
      low: (a, b) => sc(a) - sc(b) || byTime(a, b),
    };
    return list.sort(sorters[sort]);
  }, [corrections, quizzes, sort, type]);

  // Koreksi yang sudah divalidasi guru disimpan sebagai data dan tidak bisa dihapus
  const locked = (r) => Boolean(r.detail?.validation);
  const removable = items.filter((r) => !locked(r));

  const remove = async (r) => {
    if (!window.confirm('Hapus riwayat ini?')) return;
    setErr('');
    try {
      await api(r.kind === 'koreksi' ? `/api/corrections/${r.id}` : `/api/lessons/results/${r.id}`, { method: 'DELETE' });
      load();
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const removeAll = async () => {
    if (!removable.length || !window.confirm(`Hapus ${removable.length} riwayat yang sedang ditampilkan?`)) return;
    setErr('');
    let failed = 0;
    for (const r of removable) {
      try {
        await api(r.kind === 'koreksi' ? `/api/corrections/${r.id}` : `/api/lessons/results/${r.id}`, { method: 'DELETE' });
      } catch {
        failed++; // satu kegagalan tidak menghentikan penghapusan sisanya
      }
    }
    if (failed) setErr(`${failed} riwayat gagal dihapus. Coba lagi.`);
    load();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan riwayat"
          className="h-11 px-3 rounded-2xl border border-[#DFD8C8] bg-white text-sm text-navy font-semibold sm:w-72">
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <div className="flex gap-1.5 flex-wrap">
          {TYPES.map((t) => (
            <button key={t.id} type="button" onClick={() => setType(t.id)}
              className={`h-11 px-3.5 rounded-2xl text-xs font-semibold border transition ${
                type === t.id ? 'bg-tealbrand-500 text-white border-tealbrand-500' : 'bg-white text-slate-600 border-[#DFD8C8] hover:border-tealbrand-500/60'
              }`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}

      {items.length ? (
        <>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">{items.length} riwayat</span>
            <button type="button" onClick={removeAll} className="text-xs font-semibold text-red-600 hover:underline">Hapus semua yang ditampilkan</button>
          </div>
          {items.map((r) => (
            <div key={r.key} className="bg-white rounded-2xl p-4 border border-[#EAE3D5]">
              <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                {r.kind === 'koreksi' ? (
                  <button type="button" onClick={() => setOpenKey(openKey === r.key ? null : r.key)}
                    aria-expanded={openKey === r.key} className="block w-full text-left cursor-pointer">
                    <p className="font-arabic text-lg text-navy truncate" dir="auto">{r.corrected_text || 'Tulisan Arab'}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Koreksi Tulisan · {fmtDate(r.created_at)} ·{' '}
                      {locked(r) ? 'Sudah dinilai · ' : user?.role === 'siswa' ? 'Menunggu penilaian · ' : ''}
                      <span className="font-semibold text-tealbrand-700">{openKey === r.key ? 'Tutup detail' : 'Lihat detail'}</span>
                    </p>
                  </button>
                ) : (
                  <>
                    <p className="font-display text-sm font-bold text-navy truncate">Kuis {r.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{r.correct}/{r.total} benar · {fmtDate(r.created_at)}</p>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 text-xs font-bold">
                  {r.kind === 'kuis' || user?.role === 'siswa' ? 'Nilai' : 'Skor'} {r.score ?? '–'}
                </span>
                {!locked(r) && (
                  <button type="button" onClick={() => remove(r)} title="Hapus riwayat" className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              </div>
              {r.kind === 'koreksi' && openKey === r.key && (
                <div className="mt-3 pt-3 border-t border-[#F0EAE0]">
                  {user?.role === 'siswa' ? (
                    <KartuNilai data={r.detail} />
                  ) : (
                    <div className="space-y-3">
                      {r.detail.validation && <StatusValidasi validation={r.detail.validation} />}
                      <DetailKoreksi data={r.detail} />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </>
      ) : (
        <p className="text-sm text-slate-400 text-center py-10">Belum ada riwayat.</p>
      )}
    </div>
  );
}