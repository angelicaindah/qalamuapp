import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function RingkasanGuru({ onNavigate }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([
      api('/api/guru/reviews?status=pending'),
      api('/api/guru/reviews?status=done'),
      api('/api/guru/students'),
    ])
      .then(([pending, done, students]) =>
        setData([
          ['Menunggu validasi', pending.length],
          ['Sudah divalidasi', done.filter((r) => r.ai_model !== 'mock').length],
          ['Jumlah siswa', students.length],
        ])
      )
      .catch((e) => setErr(e.message));
  }, []);

  return (
    <section className="bg-white rounded-3xl p-5 border border-[#EAE3D5]">
      <h2 className="font-display font-bold text-navy mb-3">Ringkasan guru</h2>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      {!data && !err && <p className="text-sm text-slate-400">Memuat...</p>}
      {data && (
        <div className="grid grid-cols-3 gap-3">
          {data.map(([label, total]) => (
            <div key={label} className="rounded-2xl bg-cream p-3">
              <p className="font-display text-2xl font-bold text-tealbrand-700">{total}</p>
              <p className="text-xs text-slate-600">{label}</p>
            </div>
          ))}
        </div>
      )}
      <button type="button" onClick={() => onNavigate('validasi')}
        className="mt-4 h-11 px-4 rounded-2xl bg-tealbrand-500 text-white text-sm font-semibold">
        Buka antrean validasi
      </button>
    </section>
  );
}