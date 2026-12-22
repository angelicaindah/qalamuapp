import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const TEAL = '#1E9B87';
const W = 640, H = 210, PL = 40, PR = 8, PT = 12, PB = 26;

const niceMax = (v) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 10].map((m) => m * p).find((m) => m >= v);
};
const nf = new Intl.NumberFormat('id-ID');
const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)} jt` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)} rb` : String(n));
const dm = (s) => { const [, m, d] = s.split('-'); return `${d}/${m}`; };
const longDate = (s) => new Date(`${s}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-[#EAE3D5] bg-white px-4 py-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="font-display text-xl font-bold text-navy leading-tight">{value}</p>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export default function GeminiUsage() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [metric, setMetric] = useState('requests');
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    setErr('');
    api(`/api/gemini/usage?days=${days}`).then(setData).catch((e) => setErr(e.message));
  }, [days]);

  const series = data?.series || [];
  const isTokens = metric === 'tokens';
  const unit = isTokens ? 'token' : 'permintaan';

  const geo = useMemo(() => {
    const vals = series.map((d) => d[metric]);
    const max = niceMax(Math.max(0, ...vals));
    const iw = W - PL - PR, ih = H - PT - PB;
    const step = series.length ? iw / series.length : iw;
    const bw = Math.max(3, Math.min(18, step * 0.6));
    return { max, iw, ih, step, bw };
  }, [series, metric]);

  const y = (v) => PT + geo.ih - (v / geo.max) * geo.ih;
  const labelEvery = Math.ceil(series.length / 7) || 1;
  const successRate = data && data.totals.requests ? Math.round(((data.totals.requests - data.totals.errors) / data.totals.requests) * 100) : null;

  const seg = 'px-3 h-8 text-xs font-semibold rounded-lg transition';
  const on = 'bg-white text-navy shadow-sm';
  const off = 'text-slate-500 hover:text-navy';

  return (
    <section className="space-y-3" aria-label="Pemakaian Gemini">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-navy">Pemakaian Gemini</h3>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-xl bg-cream border border-[#EAE3D5]" role="group" aria-label="Metrik">
            <button type="button" className={`${seg} ${!isTokens ? on : off}`} aria-pressed={!isTokens} onClick={() => setMetric('requests')}>Permintaan</button>
            <button type="button" className={`${seg} ${isTokens ? on : off}`} aria-pressed={isTokens} onClick={() => setMetric('tokens')}>Token</button>
          </div>
          <div className="inline-flex p-0.5 rounded-xl bg-cream border border-[#EAE3D5]" role="group" aria-label="Rentang waktu">
            {[7, 14, 30].map((d) => (
              <button key={d} type="button" className={`${seg} ${days === d ? on : off}`} aria-pressed={days === d} onClick={() => setDays(d)}>{d} hari</button>
            ))}
          </div>
        </div>
      </div>

      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="Permintaan hari ini" value={nf.format(data.totals.today)} />
            <Stat label={`Permintaan ${days} hari`} value={nf.format(data.totals.requests)} />
            <Stat label={`Token ${days} hari`} value={short(data.totals.tokens)} hint={`${nf.format(data.totals.tokens)} token`} />
            <Stat label="Berhasil" value={successRate === null ? '-' : `${successRate}%`} hint={`${nf.format(data.totals.errors)} gagal`} />
          </div>

          <div className="bg-white rounded-3xl border border-[#EAE3D5] p-4">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs text-slate-500">{isTokens ? 'Token terpakai' : 'Permintaan ke Gemini'} per hari</p>
              <button type="button" onClick={() => setTable(!table)} className="text-xs font-semibold text-tealbrand-700 hover:underline">
                {table ? 'Lihat chart' : 'Lihat tabel'}
              </button>
            </div>

            {data.totals.requests === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">Belum ada pemakaian pada rentang ini. Data muncul setelah ada koreksi tulisan yang memakai Gemini.</p>
            ) : table ? (
              <div className="max-h-64 overflow-auto">
                <table className="w-full text-xs">
                  <thead className="text-left text-slate-500"><tr><th className="py-1.5 font-semibold">Tanggal</th><th className="font-semibold text-right">Permintaan</th><th className="font-semibold text-right">Gagal</th><th className="font-semibold text-right">Token</th></tr></thead>
                  <tbody className="divide-y divide-[#F0EAE0] text-navy">
                    {[...series].reverse().map((d) => (
                      <tr key={d.date}><td className="py-1.5">{longDate(d.date)}</td><td className="text-right">{nf.format(d.requests)}</td><td className="text-right">{nf.format(d.errors)}</td><td className="text-right">{nf.format(d.tokens)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="relative">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img"
                  aria-label={`Grafik batang ${unit} per hari selama ${days} hari terakhir`} onMouseLeave={() => setHover(null)}>
                  {[0, 0.5, 1].map((t) => {
                    const v = geo.max * t;
                    return (
                      <g key={t}>
                        <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke="#EAE3D5" strokeWidth="1" />
                        <text x={PL - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#94a3b8">{short(v)}</text>
                      </g>
                    );
                  })}
                  {series.map((d, i) => {
                    const cx = PL + geo.step * i + geo.step / 2;
                    const v = d[metric];
                    const h = (v / geo.max) * geo.ih;
                    const active = hover === i;
                    return (
                      <g key={d.date}>
                        {v > 0 && (
                          <path
                            d={`M${cx - geo.bw / 2},${PT + geo.ih} v${-Math.max(h - 4, 0)} q0,-4 4,-4 h${geo.bw - 8} q4,0 4,4 v${Math.max(h - 4, 0)} z`}
                            fill={TEAL} opacity={hover === null || active ? 1 : 0.45}
                          />
                        )}
                        {i % labelEvery === 0 && (
                          <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill="#94a3b8">{dm(d.date)}</text>
                        )}
                        <rect x={PL + geo.step * i} y={PT} width={geo.step} height={geo.ih} fill="transparent"
                          onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
                          aria-label={`${longDate(d.date)}: ${nf.format(v)} ${unit}`} />
                      </g>
                    );
                  })}
                </svg>
                {hover !== null && series[hover] && (
                  <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl bg-navy text-white text-[11px] px-3 py-2 shadow-lg whitespace-nowrap"
                    style={{ left: `${((PL + geo.step * hover + geo.step / 2) / W) * 100}%`, top: `${(y(series[hover][metric]) / H) * 100}%`, marginTop: -6 }}>
                    <p className="font-semibold">{longDate(series[hover].date)}</p>
                    <p>{nf.format(series[hover][metric])} {unit}</p>
                    {series[hover].errors > 0 && <p className="text-red-200">{nf.format(series[hover].errors)} gagal</p>}
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Dihitung dari panggilan Gemini yang dilakukan aplikasi ini (bukan seluruh pemakaian akun Google Anda). Kuota resmi dan batas gratis ada di{' '}
            <a className="underline" href="https://aistudio.google.com/usage" target="_blank" rel="noreferrer">Google AI Studio</a>.
          </p>
        </>
      )}
    </section>
  );
}
