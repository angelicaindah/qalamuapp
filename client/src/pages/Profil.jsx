import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Profil() {
  const { user, logout } = useAuth();
  const [report, setReport] = useState(null);
  const [reportErr, setReportErr] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/api/report').then(setReport).catch((e) => setReportErr(e.message));
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-5 border border-[#EAE3D5]">
        <p className="font-display font-bold text-navy">{user?.name}</p>
        <p className="text-xs text-slate-500">{user?.email} · {user?.role}</p>
      </div>

      <div className="rounded-3xl bg-navy text-white p-5">
        <p className="text-xs text-slate-300">Skor Rata-rata</p>
        <p className="font-display text-3xl font-bold text-amberbrand-400 mt-1">{report?.average_score ?? '–'}</p>
        {report && <p className="text-[11px] text-slate-300 mt-1">{report.total_corrections} tulisan dinilai{report.pending && user?.role === 'siswa' ? `, ${report.pending} menunggu guru` : ''}</p>}
        {reportErr && <p className="text-[11px] text-red-300 mt-1">{reportErr}</p>}
      </div>

      {report && (
        <div className="bg-white rounded-3xl p-5 border border-[#EAE3D5]">
          <h2 className="font-display text-sm font-bold text-navy">Laporan skor per kategori</h2>
          {report.categories.every((c) => c.score === null) ? (
            <p className="text-xs text-slate-500 mt-2">Belum ada data. Skor kategori muncul dari koreksi yang sudah disetujui guru.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {report.categories.map((c) => (
                <li key={c.name}>
                  <div className="flex justify-between text-xs text-navy">
                    <span>{c.name}</span>
                    <span className="font-bold">{c.score ?? '–'}</span>
                  </div>
                  <div className="h-2 mt-1 rounded-full bg-tealbrand-50 overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-tealbrand-500" style={{ width: `${c.score ?? 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button type="button" onClick={() => { logout(); navigate('/login'); }}
        className="w-full h-11 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm font-semibold">
        Keluar
      </button>
    </div>
  );
}