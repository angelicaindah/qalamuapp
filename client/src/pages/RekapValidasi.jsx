import { useEffect, useState } from 'react';
import { api } from '../api/client';

const LABEL = { disetujui: 'Disetujui', revisi: 'Direvisi', ditolak: 'Ditolak' };
const COLUMNS = [
  ['correction_id', 'ID Tulisan'], ['created_at', 'Tanggal'], ['siswa', 'Siswa'], ['guru', 'Guru'],
  ['decision', 'Keputusan'], ['skor_ai', 'Skor AI'], ['nilai_akhir', 'Nilai Akhir'], ['skor_baca', 'Skor Baca'], ['skor_koreksi', 'Skor Koreksi'],
  ['skor_penjelasan', 'Skor Penjelasan'], ['notes', 'Catatan'],
];
const fmtDate = (d) => new Date(d).toLocaleDateString('id-ID', { dateStyle: 'medium' });

// Teks yang diawali = + - @ diberi tanda petik agar tidak dijalankan sebagai rumus oleh Excel
const cell = (v) => {
  let t = String(v ?? '');
  if (/^[=+\-@]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
};

function downloadCsv(rows) {
  const lines = [
    COLUMNS.map(([, title]) => cell(title)).join(','),
    ...rows.map((r) => COLUMNS.map(([key]) => cell(r[key])).join(',')),
  ];
  // BOM di awal berkas agar Excel membaca huruf non-Latin dengan benar
  const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'rekap-validasi.csv';
  a.click();
  URL.revokeObjectURL(url);
}

const card = 'bg-white rounded-2xl p-4 border border-[#EAE3D5]';

export default function RekapValidasi() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/api/admin/validations').then(setRows).catch((e) => setErr(e.message));
  }, []);

  if (err) return <p role="alert" className="text-sm text-red-600">{err}</p>;
  if (!rows) return <p className="text-sm text-slate-400">Memuat...</p>;
  if (!rows.length) return <p className="text-sm text-slate-400 text-center py-10">Belum ada tulisan yang divalidasi guru.</p>;

  const average = (key) => (rows.reduce((sum, r) => sum + r[key], 0) / rows.length).toFixed(2);
  const stats = [
    ['Total dinilai', rows.length],
    ...Object.entries(LABEL).map(([id, label]) => [label, rows.filter((r) => r.decision === id).length]),
    ['Rata-rata skor baca', average('skor_baca')],
    ['Rata-rata skor koreksi', average('skor_koreksi')],
    ['Rata-rata skor penjelasan', average('skor_penjelasan')],
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className={card}>
            <p className="font-display text-2xl font-bold text-tealbrand-700">{value}</p>
            <p className="text-xs text-slate-600">{label}</p>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => downloadCsv(rows)}
        className="h-11 px-4 rounded-2xl bg-tealbrand-500 text-white text-sm font-semibold">
        Unduh CSV
      </button>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-xs text-left text-navy">
          <thead>
            <tr>{COLUMNS.slice(1).map(([key, title]) => <th key={key} className="p-2 whitespace-nowrap">{title}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.correction_id} className="border-t border-[#EAE3D5] align-top">
                {COLUMNS.slice(1).map(([key]) => (
                  <td key={key} className="p-2">
                    {key === 'created_at' ? fmtDate(r[key]) : key === 'decision' ? LABEL[r[key]] : r[key] ?? '-'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}