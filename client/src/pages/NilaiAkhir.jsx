import { useEffect, useState } from 'react';
import { api } from '../api/client';
import KartuNilai from '../components/KartuNilai';

const fmtDate = (d) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export default function NilaiAkhir() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/api/corrections').then(setRows).catch((e) => setErr(e.message));
  }, []);

  if (err) return <p role="alert" className="text-xs text-red-600">{err}</p>;
  if (!rows) return <p className="text-sm text-slate-400">Memuat...</p>;
  if (!rows.length) return <p className="text-sm text-slate-400 text-center py-10">Belum ada tulisan. Kirim lewat menu Koreksi Tulisan.</p>;

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.id} className="bg-white rounded-2xl p-4 border border-[#EAE3D5]">
          <p className="text-[11px] text-slate-400 mb-3">Dikirim {fmtDate(r.created_at)}</p>
          <KartuNilai data={r} />
        </div>
      ))}
    </div>
  );
}