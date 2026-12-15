import { useEffect, useRef, useState } from 'react';
import { BookOpen, FileText, Plus, Pencil, Trash2, Download, ExternalLink, X, ChevronDown, ChevronUp } from 'lucide-react';
import { api, openProtectedFile } from '../api/client';
import { useAuth } from '../context/AuthContext';

const EMPTY = { title: '', description: '', content: '' };
const hasArabic = (s) => /[\u0600-\u06FF]/.test(s);

const formatSize = (b) => {
  if (!b) return '';
  return b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
};
const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

// Tiap baris diberi arah sendiri: baris Arab tampil kanan-ke-kiri, baris Indonesia kiri-ke-kanan
function MateriText({ text }) {
  return (
    <div className="space-y-1.5 text-sm text-navy leading-relaxed">
      {text.split('\n').map((line, i) =>
        line.trim() === '' ? (
          <div key={i} className="h-2" />
        ) : (
          <p key={i} dir="auto" className={hasArabic(line) ? 'font-arabic text-xl leading-loose' : ''}>
            {line}
          </p>
        )
      )}
    </div>
  );
}

export default function Materi() {
  const { user } = useAuth();
  const canAdd = user?.role === 'guru' || user?.role === 'admin';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const [details, setDetails] = useState({});
  const [notice, setNotice] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInput = useRef(null);

  const load = () =>
    api('/api/materials')
      .then((rows) => {
        setItems(rows);
        setLoadError('');
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const toggle = async (item) => {
    if (openId === item.id) return setOpenId(null);
    setOpenId(item.id);
    setNotice('');
    if (!details[item.id]) {
      try {
        const full = await api(`/api/materials/${item.id}`);
        setDetails((d) => ({ ...d, [item.id]: full }));
      } catch (e) {
        setNotice(e.message);
      }
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY);
    setFile(null);
    setFormError('');
    if (fileInput.current) fileInput.current.value = '';
  };

  const startAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const startEdit = async (item) => {
    setNotice('');
    try {
      const full = details[item.id] || (await api(`/api/materials/${item.id}`));
      setForm({ title: full.title, description: full.description || '', content: full.content || '' });
      setEditing(full);
      setFile(null);
      setFormError('');
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setNotice(e.message);
    }
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0] || null;
    if (f && !(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) {
      setFormError('Lampiran harus berupa file PDF');
      e.target.value = '';
      return setFile(null);
    }
    setFormError('');
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim()) return setFormError('Judul materi wajib diisi');
    if (!form.content.trim() && !file && !editing?.has_file)
      return setFormError('Isi materi dengan tulisan, lampiran PDF, atau keduanya');

    const fd = new FormData();
    fd.append('title', form.title);
    fd.append('description', form.description);
    fd.append('content', form.content);
    if (file) fd.append('file', file);

    setSaving(true);
    try {
      const saved = await api(editing ? `/api/materials/${editing.id}` : '/api/materials', {
        method: editing ? 'PUT' : 'POST',
        body: fd,
      });
      setDetails((d) => ({ ...d, [saved.id]: saved }));
      resetForm();
      await load();
      setOpenId(saved.id);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Hapus materi "${item.title}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    setNotice('');
    try {
      await api(`/api/materials/${item.id}`, { method: 'DELETE' });
      if (openId === item.id) setOpenId(null);
      if (editing?.id === item.id) resetForm();
      await load();
    } catch (e) {
      setNotice(e.message);
    }
  };

  const pdf = async (item, download) => {
    setNotice('');
    try {
      await openProtectedFile(item.file_url, { download, filename: item.file_name || 'materi.pdf' });
    } catch (e) {
      setNotice(e.message);
    }
  };

  const needle = q.trim().toLowerCase();
  const filtered = items.filter(
    (m) =>
      !needle ||
      m.title.toLowerCase().includes(needle) ||
      m.description.toLowerCase().includes(needle) ||
      m.excerpt.toLowerCase().includes(needle)
  );

  const inputCls = 'w-full px-3 rounded-xl border border-[#DFD8C8] text-sm bg-white focus:outline-none focus:border-tealbrand-500';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-navy flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-tealbrand-600" /> Materi Belajar
        </h2>
        {canAdd && !showForm && (
          <button
            type="button"
            onClick={startAdd}
            className="px-3 py-1.5 rounded-xl bg-tealbrand-500 text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Tambah Materi
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs px-3 py-2 flex items-start justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Tutup">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {canAdd && showForm && (
        <form onSubmit={submit} className="bg-white rounded-2xl p-4 border border-[#EAE3D5] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy">{editing ? 'Ubah Materi' : 'Materi Baru'}</h3>
            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-navy" aria-label="Batal">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500">Judul</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={120}
              placeholder="Contoh: Isim dan Fi'il"
              className={`${inputCls} h-10 mt-1`}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500">Deskripsi singkat (opsional)</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={300}
              placeholder="Ringkasan satu kalimat"
              className={`${inputCls} h-10 mt-1`}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500">Isi materi (tulisan)</label>
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              maxLength={20000}
              rows={8}
              dir="auto"
              placeholder="Tulis materi di sini. Teks Arab boleh dicampur dengan teks Indonesia."
              className={`${inputCls} py-2 mt-1 leading-relaxed`}
            />
            <p className="text-[11px] text-slate-400 mt-1 text-right">{form.content.length} / 20000</p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500">Lampiran PDF (opsional)</label>
            {editing?.has_file && !file && (
              <p className="text-xs text-slate-500 mt-1">
                PDF saat ini: <span className="font-semibold">{editing.file_name}</span>. Pilih file baru untuk menggantinya.
              </p>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              onChange={pickFile}
              className="block w-full mt-1 text-xs text-slate-600 file:mr-3 file:px-3 file:py-2 file:rounded-xl file:border-0 file:bg-tealbrand-50 file:text-tealbrand-700 file:font-semibold"
            />
            {file && <p className="text-[11px] text-slate-400 mt-1">{file.name} · {formatSize(file.size)}</p>}
          </div>

          {formError && <p className="text-xs text-red-600">{formError}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-10 rounded-xl bg-navy text-white text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Materi'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 h-10 rounded-xl border border-[#DFD8C8] text-xs font-semibold text-slate-600"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari materi..."
        className="w-full h-11 px-4 rounded-2xl border border-[#DFD8C8] bg-white text-sm"
      />

      {loading && <p className="text-sm text-slate-400 py-8 text-center">Memuat materi...</p>}
      {loadError && <p className="text-sm text-red-600 py-4 text-center">{loadError}</p>}
      {!loading && !loadError && filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-[#DFD8C8] py-12 px-4 text-center text-sm text-slate-400">
          {items.length === 0
            ? canAdd
              ? 'Belum ada materi. Klik "Tambah Materi" untuk membuat yang pertama.'
              : 'Belum ada materi dari guru.'
            : 'Tidak ada materi yang cocok dengan pencarianmu.'}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((m) => {
          const open = openId === m.id;
          const d = details[m.id];
          return (
            <div key={m.id} className="bg-white rounded-2xl border border-[#EAE3D5] overflow-hidden">
              <div className="p-4 flex items-start justify-between gap-3">
                <button type="button" onClick={() => toggle(m)} className="min-w-0 flex-1 text-left">
                  <h3 className="font-display text-sm font-bold text-navy" dir="auto">{m.title}</h3>
                  {m.description && <p className="text-xs text-slate-500 mt-0.5" dir="auto">{m.description}</p>}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {m.has_text && (
                      <span className="px-2 py-0.5 rounded-full bg-tealbrand-50 text-tealbrand-700 text-[11px] font-semibold">
                        Tulisan
                      </span>
                    )}
                    {m.has_file && (
                      <span className="px-2 py-0.5 rounded-full bg-amberbrand-100 text-amberbrand-600 text-[11px] font-semibold flex items-center gap-1">
                        <FileText className="w-3 h-3" /> PDF {formatSize(m.file_size)}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {m.author ? `${m.author} · ` : ''}
                      {formatDate(m.created_at)}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  {m.can_manage && (
                    <>
                      <button type="button" onClick={() => startEdit(m)} title="Ubah" className="p-2 rounded-xl text-slate-400 hover:text-tealbrand-700 hover:bg-tealbrand-50">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => remove(m)} title="Hapus" className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => toggle(m)} aria-label={open ? 'Tutup' : 'Buka'} className="p-2 text-slate-400">
                    {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {open && (
                <div className="px-4 pb-4 pt-3 border-t border-[#F0EAE0] space-y-4">
                  {!d && <p className="text-xs text-slate-400">Memuat isi materi...</p>}
                  {d?.has_text && <MateriText text={d.content} />}
                  {d?.has_file && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-cream border border-[#EAE3D5] p-3">
                      <FileText className="w-5 h-5 text-amberbrand-600 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-navy truncate">{d.file_name}</p>
                        <p className="text-[11px] text-slate-400">{formatSize(d.file_size)}</p>
                      </div>
                      <button type="button" onClick={() => pdf(d, false)} className="px-3 py-1.5 rounded-xl bg-tealbrand-500 text-white text-xs font-semibold flex items-center gap-1">
                        <ExternalLink className="w-3.5 h-3.5" /> Buka PDF
                      </button>
                      <button type="button" onClick={() => pdf(d, true)} className="px-3 py-1.5 rounded-xl border border-[#DFD8C8] bg-white text-navy text-xs font-semibold flex items-center gap-1">
                        <Download className="w-3.5 h-3.5" /> Unduh
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
