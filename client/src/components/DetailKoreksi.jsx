// Rincian satu hasil koreksi: letak kata yang salah, pembetulannya, dan alasannya
const bersih = (s) => String(s || '').replace(/[.,!?:;"'()«»،؛؟]/g, '').trim();

export default function DetailKoreksi({ data }) {
  const mistakes = Array.isArray(data.mistakes) ? data.mistakes : [];
  const salah = new Set(mistakes.flatMap((m) => bersih(m.wrong).split(/\s+/)).filter(Boolean));

  return (
    <div className="space-y-3 text-left">
      {data.total_words != null && (
        <p className="text-[11px] text-slate-500">{data.correct_words} dari {data.total_words} kata sudah tepat</p>
      )}

      {data.recognized_text && (
        <div>
          <p className="text-[11px] font-semibold text-slate-500 mb-1">Tulisan terbaca (kata yang salah ditandai merah)</p>
          <p dir="rtl" className="font-arabic text-xl text-navy leading-loose text-right">
            {data.recognized_text.split(/(\s+)/).map((w, i) =>
              salah.has(bersih(w)) ? <mark key={i} className="bg-red-100 text-red-700 rounded px-1">{w}</mark> : w
            )}
          </p>
        </div>
      )}

      {data.corrected_text && (
        <div>
          <p className="text-[11px] font-semibold text-tealbrand-700 mb-1">Setelah dikoreksi</p>
          <p dir="rtl" className="font-arabic text-xl text-navy leading-loose text-right">{data.corrected_text}</p>
        </div>
      )}

      {mistakes.length > 0 ? (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-slate-500">Daftar kesalahan ({mistakes.length})</p>
          {mistakes.map((m, i) => (
            <div key={i} className="rounded-xl bg-cream border border-[#EAE3D5] p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span dir="rtl" className="font-arabic text-lg">
                  <span className="text-red-600 line-through">{m.wrong}</span>
                  {' ← '}
                  <span className="text-tealbrand-700">{m.correct}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amberbrand-100 text-amberbrand-600 text-[10px] font-bold shrink-0">{m.category}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{m.explanation}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-500">Tidak ada kesalahan yang tercatat.</p>
      )}

      {data.feedback && <p className="text-xs text-slate-600 leading-relaxed">{data.feedback}</p>}
    </div>
  );
}