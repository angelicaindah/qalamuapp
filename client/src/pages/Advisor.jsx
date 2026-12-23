import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { api } from '../api/client';

const SARAN = ['Bagaimana cara mengoreksi tulisan?', 'Di mana melihat detail kesalahan saya?', 'Bagaimana cara mengerjakan kuis?'];

export default function Advisor() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);

  const send = async (text) => {
    const q = text.trim();
    if (!q || busy) return;
    const next = [...messages, { role: 'user', content: q }];
    setMessages(next);
    setInput('');
    setErr('');
    setBusy(true);
    try {
      const { reply } = await api('/api/advisor', { method: 'POST', body: { messages: next.slice(-9) } });
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (ex) {
      setMessages(messages); // pertanyaan dikembalikan ke kolom agar bisa dikirim ulang
      setInput(q);
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#EAE3D5] flex flex-col h-[65vh]">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <p className="text-sm text-slate-500">Halo, saya AI Advisor QalaMu. Ada yang ingin ditanyakan tentang aplikasi?</p>
        {!messages.length && (
          <div className="flex flex-wrap gap-2">
            {SARAN.map((s) => (
              <button key={s} type="button" onClick={() => send(s)}
                className="px-3 py-1.5 rounded-xl border border-[#DFD8C8] bg-cream text-xs font-semibold text-navy hover:border-tealbrand-500">
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              m.role === 'user' ? 'bg-tealbrand-500 text-white' : 'bg-cream border border-[#EAE3D5] text-navy'
            }`}>
              {m.content}
            </p>
          </div>
        ))}
        {busy && <p className="text-xs text-slate-400">AI sedang mengetik...</p>}
        <div ref={endRef} />
      </div>

      {err && <p role="alert" className="px-4 pb-2 text-xs text-red-600">{err}</p>}

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="p-3 border-t border-[#F0EAE0] flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000}
          placeholder="Tulis pertanyaan..." aria-label="Pertanyaan untuk AI Advisor"
          className="flex-1 min-w-0 h-11 px-4 rounded-xl border border-[#DFD8C8] text-sm text-navy focus:outline-none focus:border-tealbrand-500" />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Kirim"
          className="w-11 h-11 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white grid place-items-center disabled:opacity-50">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
