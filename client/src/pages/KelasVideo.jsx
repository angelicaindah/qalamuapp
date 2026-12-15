import { useEffect, useState } from 'react';
import { Trash2, Plus, Play, Link as LinkIcon, Upload } from 'lucide-react';
import { api, getToken } from '../api/client';
import { useAuth } from '../context/AuthContext';

const MAX_MB = 50;
const MAX_SECONDS = 10 * 60;

// ---- Mengambil ID video dari tautan YouTube ----
function youtubeId(link) {
  try {
    const u = new URL(link.trim());
    const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
    let id = null;
    if (host === 'youtu.be') id = u.pathname.split('/')[1];
    else if (['youtube.com', 'youtube-nocookie.com'].includes(host)) {
      if (u.pathname === '/watch') id = u.searchParams.get('v');
      else {
        const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
        if (m) id = m[2];
      }
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// ---- Membaca durasi video YouTube lewat YouTube IFrame API (di browser guru) ----
let ytApi;
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!ytApi) {
    ytApi = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prev) prev();
        resolve(window.YT);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => {
        ytApi = null;
        reject(new Error('Tidak dapat terhubung ke YouTube untuk memeriksa durasi video'));
      };
      document.head.appendChild(s);
    });
  }
  return ytApi;
}

function readYoutubeDuration(id) {
  return loadYouTubeApi().then(
    (YT) =>
      new Promise((resolve, reject) => {
        const holder = document.createElement('div');
        holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:200px;height:120px;opacity:0;pointer-events:none';
        const inner = document.createElement('div');
        holder.appendChild(inner);
        document.body.appendChild(holder);

        let done = false;
        let player;
        let poll;
        const finish = (fn, val) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          clearInterval(poll);
          try { player && player.destroy(); } catch { /* abaikan */ }
          holder.remove();
          fn(val);
        };
        const timer = setTimeout(
          () => finish(reject, new Error('Durasi video tidak dapat dibaca. Pastikan tautan benar dan videonya publik.')),
          15000
        );
        player = new YT.Player(inner, {
          videoId: id,
          playerVars: { controls: 0, mute: 1, playsinline: 1 },
          events: {
            onReady: (e) => {
              e.target.mute();
              poll = setInterval(() => {
                const d = e.target.getDuration();
                if (d > 0) finish(resolve, Math.round(d));
              }, 300);
              try { e.target.playVideo(); } catch { /* abaikan */ }
            },
            onError: () => finish(reject, new Error('Video YouTube tidak dapat diputar (privat, dihapus, atau dilarang disematkan)')),
          },
        });
      })
  );
}

// ---- Unggah dengan indikator kemajuan ----
function sendVideo(fd, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/videos');
    const t = getToken();
    if (t) x.setRequestHeader('Authorization', `Bearer ${t}`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => {
      let d = {};
      try { d = JSON.parse(x.responseText); } catch { /* bukan JSON */ }
      if (x.status >= 200 && x.status < 300) resolve(d);
      else reject(new Error(d.message || 'Gagal menyimpan video'));
    };
    x.onerror = () => reject(new Error('Koneksi terputus saat mengunggah video'));
    x.onabort = () => reject(new Error('Unggahan dibatalkan'));
    x.ontimeout = () => reject(new Error('Unggahan terlalu lama. Periksa koneksi lalu coba lagi.'));
    x.send(fd);
  });
}

const fmtDuration = (s) => (s || s === 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : null);
const fmtDate = (d) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export default function KelasVideo() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('newest');
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState('youtube');
  const [link, setLink] = useState('');
  const [file, setFile] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState(0);
  const [err, setErr] = useState('');
  const [playing, setPlaying] = useState(null);
  const [playToken, setPlayToken] = useState('');

  const canManage = user?.role === 'guru' || user?.role === 'admin';

  const load = () => api('/api/videos').then(setVideos).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  // Memutar: video unggahan memakai token singkat khusus video itu (token login tidak pernah ditaruh di URL)
  const play = async (v) => {
    setErr('');
    if (v.youtube_id || !v.video_url) {
      setPlayToken('');
      return setPlaying(v.id);
    }
    try {
      const { token } = await api(`/api/videos/${v.id}/play-token`, { method: 'POST' });
      setPlayToken(token);
      setPlaying(v.id);
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const onPickFile = (e) => {
    const f = e.target.files?.[0];
    setErr('');
    if (!f) return setFile(null);
    if (!/\.mp4$/i.test(f.name) || (f.type && f.type !== 'video/mp4')) {
      e.target.value = '';
      setFile(null);
      return setErr('Format video harus MP4');
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      e.target.value = '';
      setFile(null);
      return setErr(`Ukuran video maksimal ${MAX_MB} MB`);
    }
    setFile(f);
  };

  const addVideo = async (e) => {
    e.preventDefault();
    setErr('');
    const fd = new FormData();
    fd.append('title', title);
    try {
      if (mode === 'youtube') {
        const id = youtubeId(link);
        if (!id) throw new Error('Tempel tautan video YouTube yang valid');
        setBusy('Memeriksa durasi video...');
        const seconds = await readYoutubeDuration(id);
        if (seconds > MAX_SECONDS)
          throw new Error(`Durasi video ${fmtDuration(seconds)} menit. Maksimal 10 menit.`);
        fd.append('link', link.trim());
        fd.append('duration', String(seconds));
      } else {
        if (!file) throw new Error('Pilih file video MP4 dari perangkat');
        fd.append('video', file);
      }
      setBusy(mode === 'file' ? 'Mengunggah video...' : 'Menyimpan video...');
      setProgress(0);
      await sendVideo(fd, setProgress);
      setTitle('');
      setLink('');
      setFile(null);
      setShowAdd(false);
      load();
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy('');
    }
  };

  const delVideo = async (v) => {
    if (!window.confirm(`Hapus video "${v.title}"?`)) return;
    try {
      await api(`/api/videos/${v.id}`, { method: 'DELETE' });
      if (playing === v.id) setPlaying(null);
      load();
    } catch (ex) {
      setErr(ex.message);
    }
  };

  const time = (v) => new Date(v.created_at).getTime();
  const filtered = videos
    .filter((v) => v.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'newest' ? time(b) - time(a) || b.id - a.id : time(a) - time(b) || a.id - b.id));

  const tabCls = (on) =>
    `flex-1 h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
      on ? 'bg-white text-tealbrand-700 shadow-sm' : 'text-slate-500'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        {canManage && (
          <button type="button" onClick={() => setShowAdd(!showAdd)} className="px-3 py-1.5 rounded-xl bg-tealbrand-500 text-white text-xs font-semibold flex items-center gap-1">
            <Plus className="w-4 h-4" /> Tambah Video
          </button>
        )}
      </div>

      {showAdd && canManage && (
        <form onSubmit={addVideo} className="bg-white rounded-2xl p-4 border border-[#EAE3D5] space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} placeholder="Judul Video" className="w-full h-10 px-3 rounded-xl border border-[#DFD8C8] text-sm" />

          <div className="flex gap-1 p-1 rounded-xl bg-cream border border-[#EAE3D5]">
            <button type="button" onClick={() => { setMode('youtube'); setErr(''); }} className={tabCls(mode === 'youtube')}>
              <LinkIcon className="w-3.5 h-3.5" /> Tautan YouTube
            </button>
            <button type="button" onClick={() => { setMode('file'); setErr(''); }} className={tabCls(mode === 'file')}>
              <Upload className="w-3.5 h-3.5" /> Unggah dari Perangkat
            </button>
          </div>

          {mode === 'youtube' ? (
            <div className="space-y-1.5">
              <input type="url" value={link} onChange={(e) => setLink(e.target.value)} required placeholder="https://www.youtube.com/watch?v=..." className="w-full h-10 px-3 rounded-xl border border-[#DFD8C8] text-sm" />
              <p className="text-[11px] text-slate-500">Durasi video YouTube maksimal 10 menit (diperiksa otomatis saat disimpan).</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <input type="file" accept="video/mp4,.mp4" onChange={onPickFile} className="w-full text-xs file:mr-3 file:h-9 file:px-3 file:rounded-xl file:border-0 file:bg-navy file:text-white file:text-xs file:font-semibold" />
              <p className="text-[11px] text-slate-500">
                Format MP4, ukuran maksimal {MAX_MB} MB.{file ? ` Dipilih: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)` : ''}
              </p>
            </div>
          )}

          {busy && (
            <div className="space-y-1">
              <p className="text-xs text-slate-600">{busy} {mode === 'file' ? `${progress}%` : ''}</p>
              {mode === 'file' && (
                <div className="h-2 rounded-full bg-[#EAE3D5] overflow-hidden">
                  <div className="h-full bg-tealbrand-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}
            </div>
          )}
          {err && <p className="text-xs text-red-600">{err}</p>}

          <button type="submit" disabled={!!busy} className="w-full h-10 rounded-xl bg-navy text-white text-xs font-semibold disabled:opacity-50">
            {busy ? 'Mohon tunggu...' : 'Simpan Video'}
          </button>
        </form>
      )}

      {!showAdd && err && <p role="alert" className="text-xs text-red-600">{err}</p>}

      <div className="flex flex-col sm:flex-row gap-3">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul video..."
          className="flex-1 h-11 px-4 rounded-2xl border border-[#DFD8C8] bg-white text-sm" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan video"
          className="h-11 px-3 rounded-2xl border border-[#DFD8C8] bg-white text-sm text-navy font-semibold">
          <option value="newest">Terbaru ke Terlama</option>
          <option value="oldest">Terlama ke Terbaru</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filtered.map((v) => {
          const isPlaying = playing === v.id;
          return (
            <div key={v.id} className="bg-white rounded-2xl border border-[#EAE3D5] overflow-hidden flex flex-col">
              <div className="aspect-video bg-navy relative">
                {isPlaying ? (
                  v.youtube_id ? (
                    <iframe
                      title={v.title}
                      src={`https://www.youtube-nocookie.com/embed/${v.youtube_id}?autoplay=1&rel=0`}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                      className="absolute inset-0 w-full h-full"
                    />
                  ) : v.video_url ? (
                    <video src={`${v.video_url}?t=${encodeURIComponent(playToken)}`} controls autoPlay className="absolute inset-0 w-full h-full bg-black" />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center text-xs text-white/80">Video tidak dapat diputar di sini</div>
                  )
                ) : (
                  <button type="button" onClick={() => (v.youtube_id || v.video_url ? play(v) : window.open(v.link_url, '_blank', 'noreferrer'))} className="absolute inset-0 w-full h-full group" aria-label={`Putar ${v.title}`}>
                    {v.youtube_id && (
                      <img src={`https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" loading="lazy" />
                    )}
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="w-12 h-12 rounded-full bg-white/90 group-hover:bg-white flex items-center justify-center text-tealbrand-700 shadow">
                        <Play className="w-5 h-5 ml-0.5" />
                      </span>
                    </span>
                  </button>
                )}
              </div>
              <div className="p-4 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-navy break-words">{v.title}</h3>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {fmtDate(v.created_at)}
                    {fmtDuration(v.duration_seconds) ? ` · ${fmtDuration(v.duration_seconds)} menit` : ''}
                    {' · '}{v.kind === 'file' ? 'Dari perangkat' : 'YouTube'}
                  </p>
                  {v.link_url && (
                    <a href={v.link_url} target="_blank" rel="noreferrer" className="text-xs text-tealbrand-600 hover:underline mt-1 inline-block">Buka Video →</a>
                  )}
                </div>
                {canManage && (
                  <button type="button" onClick={() => delVideo(v)} title="Hapus video" className="text-slate-400 hover:text-red-600 p-1 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {!filtered.length && <p className="text-sm text-slate-400 text-center py-10">Belum ada video.</p>}
    </div>
  );
}
