const LABEL = { disetujui: 'Disetujui guru', revisi: 'Disetujui dengan revisi', ditolak: 'Koreksi AI ditolak guru' };

// Status validasi guru pada satu hasil koreksi (tampilan siswa)
export default function StatusValidasi({ validation }) {
  if (!validation) return <p className="text-xs text-slate-500">Belum divalidasi guru. Hasil ini masih koreksi awal dari AI.</p>;
  return (
    <div className="rounded-xl bg-tealbrand-50 p-3 space-y-1 text-left">
      <p className="text-xs font-bold text-tealbrand-700">
        {LABEL[validation.decision]}{validation.guru_name ? ` oleh ${validation.guru_name}` : ''}
      </p>
      {validation.final_text && (
        <>
          <p className="text-xs text-slate-600">Koreksi dari guru:</p>
          <p dir="rtl" className="font-arabic text-xl text-navy leading-loose text-right">{validation.final_text}</p>
        </>
      )}
      {validation.missed && <p dir="auto" className="text-xs text-slate-600">Tambahan pemeriksaan: {validation.missed}</p>}
      {validation.notes && <p className="text-xs text-slate-600">Catatan: {validation.notes}</p>}
    </div>
  );
}