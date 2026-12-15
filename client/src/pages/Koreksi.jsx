import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';

const MAX_MB = 5;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function Koreksi() {
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const inputRef = useRef(null);

  // Bebaskan memori pratinjau saat diganti atau halaman ditutup
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const onPickFile = async (e) => {
    const file = e.target.files?.[0];
    // Dikosongkan agar memilih foto yang sama lagi (mis. setelah gagal) tetap memicu pemeriksaan
    if (inputRef.current) inputRef.current.value = '';
    if (!file) return;

    setResult(null);
    setErr('');
    if (!TYPES.includes(file.type)) return setErr('Format foto harus JPG, PNG, atau WEBP');
    if (file.size > MAX_MB * 1024 * 1024) return setErr(`Ukuran foto maksimal ${MAX_MB} MB`);

    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      setResult(await api('/api/corrections', { method: 'POST', body: fd }));
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  const mistakes = result?.mistakes || [];

  return (
    <div className="space-y-4">
      <div className="h-64 rounded-3xl bg-white border-2 border-dashed border-[#DFD7C6] flex items-center justify-center overflow-hidden">
        {preview ? <img src={preview} alt="Pratinjau" className="w-full h-full object-contain" /> : <span className="text-sm text-slate-400">Pilih foto tulisan Arab</span>}
      </div>
      <label className={`block text-center py-3 rounded-xl text-white text-sm font-semibold ${busy ? 'bg-tealbrand-500/60 cursor-wait' : 'bg-tealbrand-500 hover:bg-tealbrand-600 cursor-pointer'}`}>
        {busy ? 'Memeriksa tulisan...' : 'Unggah / Pindai Foto'}
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={onPickFile} className="hidden" />
      </label>
      {err && <p role="alert" className="text-xs text-red-600 text-center">{err}</p>}

      {result && (
        <div className="bg-white rounded-3xl p-5 border border-[#EAE3D5] space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-navy">Skor Evaluasi</span>
            <span className="px-3 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 font-bold text-sm">{result.score}</span>
          </div>
          <p className="text-[11px] text-slate-500">
            {result.correct_words} dari {result.total_words} kata sudah tepat
          </p>

          {result.recognized_text && (
            <div>
              <p className="text-[11px] font-semibold text-slate-500 mb-1">Tulisan terbaca</p>
              <p dir="rtl" className="font-arabic text-xl text-navy leading-loose">{result.recognized_text}</p>
            </div>
          )}
          {result.corrected_text && (
            <div>
              <p className="text-[11px] font-semibold text-tealbrand-700 mb-1">Setelah dikoreksi</p>
              <p dir="rtl" className="font-arabic text-xl text-navy leading-loose">{result.corrected_text}</p>
            </div>
          )}

          {mistakes.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-500">Daftar kesalahan ({mistakes.length})</p>
              {mistakes.map((m, i) => (
                <div key={i} className="rounded-xl bg-cream border border-[#EAE3D5] p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span dir="rtl" className="font-arabic text-lg">
                      <span className="text-red-600 line-through">{m.wrong}</span>
                      {' → '}
                      <span className="text-tealbrand-700">{m.correct}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amberbrand-100 text-amberbrand-600 text-[10px] font-bold shrink-0">{m.category}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{m.explanation}</p>
                </div>
              ))}
            </div>
          )}

          {result.feedback && <p className="text-xs text-slate-600 leading-relaxed">{result.feedback}</p>}
        </div>
      )}
    </div>
  );
}
