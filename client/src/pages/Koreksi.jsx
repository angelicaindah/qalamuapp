import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const MAX_MB = 5; // batas server (src/routes/corrections.js)
const MAX_ORIGINAL_MB = 25; // batas foto asli sebelum dikompres di browser
const MAX_SIDE = 1800; // sisi terpanjang foto setelah dikecilkan (px)

// Foto kamera HP biasanya 4-12 MB, sedangkan server hanya menerima JPG/PNG/WEBP maks. 5 MB.
// Fungsi ini mengecilkan foto dan mengubahnya menjadi JPEG, sehingga foto dari galeri
// maupun kamera selalu lolos. Orientasi EXIF (foto miring) ikut diperbaiki oleh browser.
async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Foto tidak bisa dibaca. Gunakan format JPG, PNG, atau WEBP.'));
      el.src = url;
    });

    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // PNG transparan -> latar putih
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    for (const quality of [0.88, 0.75, 0.6]) {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= MAX_MB * 1024 * 1024) return blob;
    }
    throw new Error(`Ukuran foto maksimal ${MAX_MB} MB`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Koreksi() {
  const { user } = useAuth();
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [camOpen, setCamOpen] = useState(false); // jendela kamera (untuk laptop/PC)
  const [camErr, setCamErr] = useState('');

  const galleryRef = useRef(null);
  const cameraRef = useRef(null); // input kamera bawaan HP
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Bebaskan memori pratinjau saat diganti atau halaman ditutup
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // Menyalakan webcam saat jendela kamera dibuka, mematikannya saat ditutup / halaman ditinggalkan
  useEffect(() => {
    if (!camOpen) return undefined;
    let cancelled = false;

    (async () => {
      setCamErr('');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (ex) {
        if (cancelled) return;
        setCamErr(
          ex.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser, atau unggah foto dari galeri.'
            : ex.name === 'NotFoundError'
              ? 'Kamera tidak ditemukan di perangkat ini. Silakan unggah foto dari galeri.'
              : 'Kamera tidak dapat dibuka. Silakan unggah foto dari galeri.'
        );
      }
    })();

    const onKey = (e) => e.key === 'Escape' && setCamOpen(false);
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKey);
      stopCamera();
    };
  }, [camOpen, stopCamera]);

  // Satu pintu untuk semua sumber foto (galeri, kamera HP, webcam)
  const handleImage = async (file) => {
    setResult(null);
    setErr('');
    if (!file.type.startsWith('image/')) return setErr('Format foto harus JPG, PNG, atau WEBP');
    if (file.size > MAX_ORIGINAL_MB * 1024 * 1024) return setErr(`Ukuran foto terlalu besar (maksimal ${MAX_ORIGINAL_MB} MB)`);

    setBusy(true);
    try {
      const jpeg = await compressImage(file);
      setPreview(URL.createObjectURL(jpeg));
      const fd = new FormData();
      fd.append('image', jpeg, 'tulisan.jpg');
      setResult(await api('/api/corrections', { method: 'POST', body: fd }));
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  const onPickFile = (e) => {
    const file = e.target.files?.[0];
    // Dikosongkan agar memilih foto yang sama lagi (mis. setelah gagal) tetap memicu pemeriksaan
    e.target.value = '';
    if (file) handleImage(file);
  };

  const openCamera = () => {
    setErr('');
    const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches;
    if (isTouchDevice) {
      // HP/tablet: buka aplikasi kamera bawaan (fokus & kualitas terbaik)
      cameraRef.current?.click();
    } else if (navigator.mediaDevices?.getUserMedia) {
      // Laptop/PC: pakai webcam lewat jendela kamera
      setCamOpen(true);
    } else {
      setErr('Kamera tidak tersedia di browser ini (butuh alamat https). Silakan unggah foto dari galeri.');
    }
  };

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d').drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        setCamOpen(false);
        if (blob) handleImage(blob);
      },
      'image/jpeg',
      0.92
    );
  };

  const mistakes = result?.mistakes || [];

  return (
    <div className="space-y-4">
      <div className="h-64 rounded-3xl bg-white border-2 border-dashed border-[#DFD7C6] flex items-center justify-center overflow-hidden">
        {preview ? (
          <img src={preview} alt="Pratinjau" className="w-full h-full object-contain" />
        ) : (
          <span className="text-sm text-slate-400 text-center px-6">Unggah foto atau pindai tulisan Arab dengan kamera</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => galleryRef.current?.click()}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-semibold ${busy ? 'bg-tealbrand-500/60 cursor-wait' : 'bg-tealbrand-500 hover:bg-tealbrand-600'}`}
        >
          <ImagePlus className="w-4 h-4" />
          {busy ? 'Memeriksa...' : 'Unggah Foto'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={openCamera}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl border border-tealbrand-500 bg-white text-tealbrand-700 text-sm font-semibold ${busy ? 'opacity-60 cursor-wait' : 'hover:bg-tealbrand-50'}`}
        >
          <Camera className="w-4 h-4" />
          Pindai Kamera
        </button>
      </div>
      <p className="text-[11px] text-slate-500 text-center">
        Tips: pastikan tulisan memenuhi bingkai, cahaya cukup, dan tidak ada bayangan.
      </p>

      {/* Input tersembunyi: galeri/berkas, dan kamera bawaan HP */}
      <input ref={galleryRef} type="file" accept="image/*" disabled={busy} onChange={onPickFile} className="hidden" />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" disabled={busy} onChange={onPickFile} className="hidden" />

      {err && <p role="alert" className="text-xs text-red-600 text-center">{err}</p>}

      {result?.pending && (
        <p role="status" className="bg-white rounded-2xl p-4 border border-[#EAE3D5] text-sm text-navy">
          Tulisan sudah terkirim ke guru. Nilai dan catatan akan muncul di menu Nilai Akhir setelah diperiksa.
        </p>
      )}

      {result && !result.pending && (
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
                      {' ← '}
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
          <p className="text-xs text-slate-500">
            {user?.role === 'siswa'
              ? 'Belum divalidasi guru. Hasil validasi muncul di menu Riwayat.'
              : 'Ini hasil AI. Koreksi milik akun guru dan admin tidak melalui validasi.'}
          </p>
        </div>
      )}

      {/* Jendela kamera untuk laptop/PC */}
      {camOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pindai tulisan dengan kamera"
          className="fixed inset-0 z-50 bg-navy/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl bg-white rounded-3xl overflow-hidden">
            <div className="relative bg-black aspect-[4/3]">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-contain" />
              {camErr && (
                <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">{camErr}</p>
              )}
            </div>
            <div className="p-4 flex gap-3">
              <button
                type="button"
                onClick={() => setCamOpen(false)}
                className="flex-1 py-3 rounded-xl border border-[#DFD7C6] text-sm font-semibold text-slate-600 hover:bg-cream"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={capture}
                disabled={!!camErr}
                className="flex-1 py-3 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white text-sm font-semibold disabled:opacity-50"
              >
                Ambil Foto
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}