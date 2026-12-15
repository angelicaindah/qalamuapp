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
        {report && <p className="text-[11px] text-slate-300 mt-1">{report.total_corrections} koreksi tulisan</p>}
        {reportErr && <p className="text-[11px] text-red-300 mt-1">{reportErr}</p>}
      </div>

      <button type="button" onClick={() => { logout(); navigate('/login'); }}
        className="w-full h-11 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm font-semibold">
        Keluar
      </button>
    </div>
  );
}
