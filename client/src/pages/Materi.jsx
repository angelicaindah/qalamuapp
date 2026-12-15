import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../api/client';

const LETTERS = ['A', 'B', 'C', 'D'];
const hasArabic = (s) => /[\u0600-\u06FF]/.test(s || '');

// Teks Arab memakai font Amiri dan arah kanan-ke-kiri
function Ar({ children, className = '', size = 'text-xl' }) {
  return (
    <span dir="rtl" className={`font-arabic ${size} ${className}`}>
      {children}
    </span>
  );
}

// Teks campuran Indonesia + Arab: hanya potongan Arab yang memakai font Arab dan arah kanan-ke-kiri
const AR_RUN = /([\u0600-\u06FF\u0750-\u077F][\u0600-\u06FF\u0750-\u077F\s]*[\u0600-\u06FF\u0750-\u077F])/g;
function Mixed({ text, arSize = 'text-xl', className = '' }) {
  return (
    <span dir="ltr" className={className}>
      {String(text).split(AR_RUN).map((part, i) =>
        i % 2 ? (
          <span key={i} dir="rtl" className={`font-arabic ${arSize} align-middle`}>{part}</span>
        ) : (
          part
        )
      )}
    </span>
  );
}

function predicate(score) {
  if (score >= 80) return { label: 'Sangat Baik', color: 'text-tealbrand-700', bg: 'bg-tealbrand-50' };
  if (score >= 60) return { label: 'Cukup Baik', color: 'text-amberbrand-600', bg: 'bg-amberbrand-100' };
  return { label: 'Perlu Belajar Lagi', color: 'text-red-600', bg: 'bg-red-50' };
}

export default function Materi({ onNavigate }) {
  const [chapters, setChapters] = useState([]);
  const [lesson, setLesson] = useState(null);
  const [view, setView] = useState('list'); // list | detail | quiz | result
  const [answers, setAnswers] = useState([]);
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const loadChapters = () => api('/api/lessons').then(setChapters).catch((e) => setErr(e.message));
  useEffect(() => {
    loadChapters();
  }, []);

  const openLesson = async (id) => {
    setErr('');
    try {
      setLesson(await api(`/api/lessons/${id}`));
      setView('detail');
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErr(e.message);
    }
  };

  const startQuiz = () => {
    setAnswers(Array(lesson.questions.length).fill(null));
    setCurrent(0);
    setResult(null);
    setErr('');
    setView('quiz');
    window.scrollTo({ top: 0 });
  };

  const submitQuiz = async () => {
    setBusy(true);
    setErr('');
    try {
      const res = await api(`/api/lessons/${lesson.id}/quiz`, { method: 'POST', body: { answers } });
      setResult(res);
      setView('result');
      window.scrollTo({ top: 0 });
      loadChapters();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const backToList = () => {
    setView('list');
    setLesson(null);
    setResult(null);
    setErr('');
  };

  // ------------------------------------------------------------ DAFTAR BAB
  if (view === 'list') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-navy">Materi Bahasa Arab Kelas IV MI</h2>
          <p className="text-xs text-slate-500 mt-1">
            Pelajari {chapters.length || ''} bab, lalu kerjakan kuis pilihan ganda di akhir setiap bab. Nilaimu langsung muncul.
          </p>
        </div>
        {err && <p className="text-xs text-red-600">{err}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {chapters.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => openLesson(c.id)}
              className="text-left bg-white rounded-2xl p-4 border border-[#EAE3D5] hover:border-tealbrand-500 transition flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-9 h-9 rounded-xl bg-tealbrand-50 text-tealbrand-700 font-display font-bold flex items-center justify-center shrink-0">
                  {c.id}
                </span>
                <Ar size="text-2xl" className="text-navy">{c.title_ar}</Ar>
              </div>
              <div>
                <p className="font-display text-sm font-bold text-navy">Bab {c.id}: {c.title_id}</p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{c.summary}</p>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">{c.question_count} soal kuis</span>
                {c.best_score !== null ? (
                  <span className="px-2.5 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 font-bold">
                    Nilai terbaik {c.best_score}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-cream border border-[#EAE3D5] text-slate-500 font-semibold">
                    Belum dikerjakan
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------ DETAIL MATERI
  if (view === 'detail' && lesson) {
    return (
      <div className="space-y-5">
        <button type="button" onClick={backToList} className="text-xs font-semibold text-tealbrand-700 flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Semua Bab
        </button>

        <div className="rounded-3xl bg-gradient-to-br from-tealbrand-600 to-tealbrand-700 text-white p-5 sm:p-6">
          <p className="text-xs text-tealbrand-50/90">Bab {lesson.id}</p>
          <Ar size="text-3xl" className="block mt-1">{lesson.title_ar}</Ar>
          <h2 className="font-display text-xl font-bold mt-1">{lesson.title_id}</h2>
          <p className="text-sm text-tealbrand-50/90 mt-2">{lesson.summary}</p>
        </div>

        <section className="bg-white rounded-2xl p-5 border border-[#EAE3D5]">
          <h3 className="font-display text-sm font-bold text-navy mb-2">Tujuan Pembelajaran</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600">
            {lesson.objectives.map((o) => <li key={o}>{o}</li>)}
          </ul>
        </section>

        <section className="bg-white rounded-2xl p-5 border border-[#EAE3D5]">
          <h3 className="font-display text-sm font-bold text-navy mb-3">Kosakata (Mufradat)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Arti</th>
                  <th className="py-2 pr-3 font-semibold">Cara baca</th>
                  <th className="py-2 text-right font-semibold">Arab</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {lesson.vocab.map((w) => (
                  <tr key={w.ar + w.id}>
                    <td className="py-2 pr-3 text-navy">{w.id}</td>
                    <td className="py-2 pr-3 text-slate-500 italic">{w.latin}</td>
                    <td className="py-2 text-right"><Ar size="text-xl" className="text-navy">{w.ar}</Ar></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white rounded-2xl p-5 border border-[#EAE3D5]">
          <h3 className="font-display text-sm font-bold text-navy">Percakapan (Hiwar)</h3>
          <p className="text-xs text-slate-500 mt-1 mb-3">{lesson.dialogue.intro}</p>
          <div className="space-y-2.5">
            {lesson.dialogue.lines.map((l, i) => (
              <div key={i} className="rounded-xl bg-cream border border-[#EAE3D5] p-3">
                <div dir="rtl" className="font-arabic text-lg text-navy leading-loose">
                  <span className="text-tealbrand-700 font-bold">{l.speaker}:</span> {l.ar}
                </div>
                <p className="text-xs text-slate-500 mt-1">{l.id}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-5 border border-[#EAE3D5] space-y-3">
          <h3 className="font-display text-sm font-bold text-navy">Catatan Kaidah</h3>
          {lesson.notes.map((n) => (
            <div key={n.title} className="rounded-xl bg-amberbrand-100/60 p-3.5">
              <p className="text-xs font-bold text-navy">{n.title}</p>
              <p className="text-sm text-slate-600 mt-1 leading-loose"><Mixed text={n.body} /></p>
            </div>
          ))}
        </section>

        <section className="bg-white rounded-2xl p-5 border border-[#EAE3D5]">
          <h3 className="font-display text-sm font-bold text-navy mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-tealbrand-600" /> Bacaan (Qira’ah)
          </h3>
          <Ar size="text-lg" className="block text-navy mb-1 font-bold">{lesson.reading.title}</Ar>
          <p dir="rtl" className="font-arabic text-xl text-navy leading-loose">{lesson.reading.ar}</p>
          <p className="text-xs text-slate-500 mt-3 leading-relaxed"><span className="font-semibold">Artinya:</span> {lesson.reading.id}</p>
        </section>

        <button
          type="button"
          onClick={startQuiz}
          className="w-full h-12 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
        >
          <ClipboardCheck className="w-5 h-5" /> Mulai Kuis Bab {lesson.id} ({lesson.questions.length} soal)
        </button>
      </div>
    );
  }

  // ------------------------------------------------------------ KUIS
  if (view === 'quiz' && lesson) {
    const total = lesson.questions.length;
    const qn = lesson.questions[current];
    const answered = answers.filter((a) => a !== null).length;
    const pick = (i) => setAnswers((prev) => prev.map((a, k) => (k === current ? i : a)));

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setView('detail')} className="text-xs font-semibold text-tealbrand-700 flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Materi
          </button>
          <span className="text-xs font-semibold text-slate-500">Terjawab {answered}/{total}</span>
        </div>

        <div>
          <p className="font-display text-sm font-bold text-navy">Kuis Bab {lesson.id}: {lesson.title_id}</p>
          <div className="mt-2 h-2 rounded-full bg-[#EAE3D5] overflow-hidden">
            <div className="h-full bg-tealbrand-500 transition-all" style={{ width: `${(answered / total) * 100}%` }} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EAE3D5] space-y-4">
          <p className="text-[11px] font-semibold text-tealbrand-700">Soal {current + 1} dari {total}</p>
          <p className="text-navy leading-loose text-sm font-semibold">
            <Mixed text={qn.question} arSize="text-2xl" />
          </p>
          <div className="space-y-2.5">
            {qn.options.map((opt, i) => {
              const active = answers[current] === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(i)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${
                    active ? 'border-tealbrand-500 bg-tealbrand-50' : 'border-[#DFD8C8] bg-white hover:border-tealbrand-500/60'
                  }`}
                >
                  <span className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                    active ? 'bg-tealbrand-500 text-white' : 'bg-cream text-slate-500'
                  }`}>{LETTERS[i]}</span>
                  <span dir="auto" className={`flex-1 text-navy ${hasArabic(opt) ? 'font-arabic text-xl' : 'text-sm'}`}>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 justify-center">
          {answers.map((a, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrent(i)}
              className={`w-8 h-8 rounded-lg text-xs font-bold border transition ${
                i === current
                  ? 'bg-navy text-white border-navy'
                  : a !== null
                    ? 'bg-tealbrand-50 text-tealbrand-700 border-tealbrand-100'
                    : 'bg-white text-slate-400 border-[#DFD8C8]'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {err && <p className="text-xs text-red-600 text-center">{err}</p>}

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={current === 0}
            onClick={() => setCurrent(current - 1)}
            className="flex-1 h-11 rounded-xl border border-[#DFD8C8] bg-white text-sm font-semibold text-navy disabled:opacity-40 flex items-center justify-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Sebelumnya
          </button>
          {current < total - 1 ? (
            <button
              type="button"
              onClick={() => setCurrent(current + 1)}
              className="flex-1 h-11 rounded-xl bg-navy text-white text-sm font-semibold flex items-center justify-center gap-1"
            >
              Selanjutnya <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={busy || answered < total}
              onClick={submitQuiz}
              className="flex-1 h-11 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white text-sm font-semibold disabled:opacity-40"
            >
              {busy ? 'Menilai...' : 'Kumpulkan Jawaban'}
            </button>
          )}
        </div>
        {current === total - 1 && answered < total && (
          <p className="text-[11px] text-slate-500 text-center">Jawab semua soal ({total - answered} belum terjawab) untuk mengumpulkan.</p>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------ HASIL
  if (view === 'result' && lesson && result) {
    const p = predicate(result.score);
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-3xl p-6 border border-[#EAE3D5] text-center">
          <p className="text-xs text-slate-500">Hasil Kuis Bab {lesson.id}: {lesson.title_id}</p>
          <p className="font-display text-6xl font-bold text-tealbrand-600 mt-3">{result.score}</p>
          <p className="text-sm text-slate-500 mt-1">{result.correct} dari {result.total} soal benar</p>
          <span className={`inline-block mt-3 px-3 py-1 rounded-full text-xs font-bold ${p.bg} ${p.color}`}>{p.label}</span>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={startQuiz} className="flex-1 min-w-[140px] h-11 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white text-sm font-semibold flex items-center justify-center gap-2">
            <RotateCcw className="w-4 h-4" /> Ulangi Kuis
          </button>
          <button type="button" onClick={() => setView('detail')} className="flex-1 min-w-[140px] h-11 rounded-xl border border-[#DFD8C8] bg-white text-sm font-semibold text-navy">
            Baca Materi Lagi
          </button>
          <button type="button" onClick={backToList} className="flex-1 min-w-[140px] h-11 rounded-xl border border-[#DFD8C8] bg-white text-sm font-semibold text-navy">
            Pilih Bab Lain
          </button>
        </div>
        {onNavigate && (
          <button type="button" onClick={() => onNavigate('riwayat')} className="text-xs font-semibold text-tealbrand-700 hover:underline">
            Lihat di Riwayat →
          </button>
        )}

        <div className="space-y-3">
          <h3 className="font-display text-sm font-bold text-navy">Pembahasan</h3>
          {lesson.questions.map((qn, i) => {
            const r = result.review[i];
            return (
              <div key={i} className={`rounded-2xl p-4 border ${r.is_correct ? 'bg-tealbrand-50/60 border-tealbrand-100' : 'bg-red-50/60 border-red-100'}`}>
                <div className="flex items-start gap-2">
                  {r.is_correct ? <CheckCircle2 className="w-5 h-5 text-tealbrand-600 shrink-0" /> : <XCircle className="w-5 h-5 text-red-500 shrink-0" />}
                  <p className="text-navy flex-1 text-sm font-semibold leading-loose">
                    {i + 1}. <Mixed text={qn.question} arSize="text-xl" />
                  </p>
                </div>
                <div className="mt-2 pl-7 space-y-1 text-xs">
                  <p className="text-slate-600">
                    Jawabanmu:{' '}
                    {r.chosen === null ? <span className="italic">tidak dijawab</span> : <span dir="auto" className={`font-semibold ${hasArabic(qn.options[r.chosen]) ? 'font-arabic text-base' : ''}`}>{LETTERS[r.chosen]}. {qn.options[r.chosen]}</span>}
                  </p>
                  {!r.is_correct && (
                    <p className="text-tealbrand-700">
                      Jawaban benar:{' '}
                      <span dir="auto" className={`font-semibold ${hasArabic(qn.options[r.correct_index]) ? 'font-arabic text-base' : ''}`}>{LETTERS[r.correct_index]}. {qn.options[r.correct_index]}</span>
                    </p>
                  )}
                  <p className="text-slate-500 leading-loose"><Mixed text={r.explanation} arSize="text-base" /></p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
