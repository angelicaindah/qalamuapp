import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function RingkasanRekap({ onNavigate }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/api/admin/validations').then(setRows).catch((e) => setErr(e.message));
  }, []);

  const count = (decision) => rows.filter((r) => r.decision === decision).length;

  return (
    <section className="bg-white rounded-3xl p-5 border border-[#EAE3D5]">
      <h2 className="font-display font-bold text-navy mb-3">Rekap validasi</h2>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {!rows && !err && <p className="text-sm text-slate-400">Memuat...</p>}
      {rows && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Total dinilai', rows.length],
            ['Disetujui', count('disetujui')],
            ['Direvisi', count('revisi')],
            ['Ditolak', count('ditolak')],
          ].map(([label, total]) => (
            <div key={label} className="rounded-2xl bg-cream p-3">
              <p className="font-display text-2xl font-bold text-tealbrand-700">{total}</p>
              <p className="text-xs text-slate-600">{label}</p>
            </div>
          ))}
        </div>
      )}
      <button type="button" onClick={() => onNavigate('rekap')}
        className="mt-4 h-11 px-4 rounded-2xl bg-tealbrand-500 text-white text-sm font-semibold">
        Lihat rekap lengkap
      </button>
    </section>
  );
}