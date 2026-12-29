import { useEffect, useRef, useState } from 'react';
import { Users, BookOpen } from 'lucide-react';
import { api } from '../api/client';
import DetailKoreksi from '../components/DetailKoreksi';

export default function GuruPanel() {
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const [loadingRows, setLoadingRows] = useState(false);
  const [err, setErr] = useState('');
  const [openId, setOpenId] = useState(null); // koreksi siswa yang sedang dibuka rinciannya
  const latest = useRef(null);

  useEffect(() => {
    api('/api/guru/students').then(setStudents).catch((e) => setErr(e.message));
  }, []);

  const openStudent = async (s) => {
    latest.current = s.id;
    setSelected(s);
    setOpenId(null);
    setCorrections([]);
    setErr('');
    setLoadingRows(true);
    try {
      const rows = await api(`/api/guru/students/${s.id}/corrections`);
      // Abaikan jawaban terlambat bila guru sudah berpindah ke siswa lain
      if (latest.current === s.id) setCorrections(rows);
    } catch (ex) {
      if (latest.current === s.id) setErr(ex.message);
    } finally {
      if (latest.current === s.id) setLoadingRows(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-navy flex items-center gap-2">
            <Users className="w-5 h-5 text-tealbrand-600" /> Daftar Siswa
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700">
            {students.length} Siswa
          </span>
        </div>

        {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
        <div className="space-y-2.5">
          {students.map((s) => {
            const active = selected?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => openStudent(s)}
                className={`w-full text-left rounded-2xl p-4 border flex items-center justify-between transition ${
                  active
                    ? 'bg-tealbrand-50 border-tealbrand-500'
                    : 'bg-white border-[#EAE3D5] hover:border-tealbrand-500/60'
                }`}
              >
                <div>
                  <p className="font-display font-bold text-sm text-navy">{s.name}</p>
                  <p className="text-xs text-slate-500">{s.email} · {s.total_corrections} koreksi</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-white border border-[#EAE3D5] text-tealbrand-700 text-xs font-bold">
                  Skor: {s.average_score ?? '–'}
                </span>
              </button>
            );
          })}
          {!students.length && (
            <div className="bg-white rounded-2xl p-8 border border-[#EAE3D5] text-center text-sm text-slate-400">
              Belum ada siswa terdaftar.
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-6">
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#EAE3D5] min-h-[280px]">
          <h2 className="font-display text-base font-bold text-navy flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-amberbrand-600" />
            {selected ? `Riwayat Koreksi: ${selected.name}` : 'Detail Progres Siswa'}
          </h2>
          {!selected ? (
            <p className="text-sm text-slate-400 py-12 text-center">
              Pilih salah satu siswa di sebelah kiri untuk melihat riwayat koreksi dan feedback AI-nya.
            </p>
          ) : loadingRows ? (
            <p className="text-sm text-slate-400 py-12 text-center">Memuat riwayat...</p>
          ) : corrections.length ? (
            <div className="space-y-3">
              {corrections.map((c) => (
                <div key={c.id} className="p-3.5 rounded-2xl bg-cream border border-[#EAE3D5]">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-arabic text-xl text-navy" dir="rtl">{c.corrected_text}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-tealbrand-50 text-tealbrand-700 text-xs font-bold shrink-0">
                      AI {c.score} · Akhir {c.nilai_akhir ?? '–'}
                    </span>
                  </div>
                  <button type="button" onClick={() => setOpenId(openId === c.id ? null : c.id)}
                    aria-expanded={openId === c.id} className="mt-2 text-xs font-semibold text-tealbrand-700 hover:underline">
                    {openId === c.id ? 'Tutup detail' : 'Lihat detail'}
                  </button>
                  {openId === c.id ? (
                    <div className="mt-2 pt-3 border-t border-[#EAE3D5]">
                      <DetailKoreksi data={c} />
                    </div>
                  ) : (
                    c.feedback && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{c.feedback}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-12 text-center">Siswa ini belum memiliki riwayat koreksi.</p>
          )}
        </div>
      </div>
    </div>
  );
}