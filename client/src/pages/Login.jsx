import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  KeyRound,
  Eye,
  EyeOff,
  ArrowLeft,
  GraduationCap,
  BookOpenCheck,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { api, setToken } from '../api/client';
import { useAuth } from '../context/AuthContext';

// Akun contoh dibuat oleh `npm run db:seed`. Tombol isi-cepat hanya muncul saat pengembangan
// (atau bila VITE_SHOW_DEMO=true saat build), tidak di versi produksi.
const SHOW_DEMO = import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO === 'true';
const DEMO = {
  siswa: { email: 'siswa1@qalamu.id', password: 'Siswa12345' },
  guru: { email: 'guru1@qalamu.id', password: 'Guru12345' },
  admin: { email: 'admin@qalamu.id', password: 'Admin12345' },
};

const ROLES = [
  { id: 'siswa', label: 'Siswa', icon: GraduationCap, desc: 'Pindai tulisan Arab & pantau skor' },
  { id: 'guru', label: 'Guru', icon: BookOpenCheck, desc: 'Pantau progres siswa & kelola video' },
  { id: 'admin', label: 'Admin', icon: ShieldCheck, desc: 'Kelola seluruh pengguna & konten' },
];

export default function Login() {
  // Pintu khusus admin: /login?panel=pengelola
  const adminMode = new URLSearchParams(window.location.search).get('panel') === 'pengelola';
  const visibleRoles = ROLES.filter((r) => (r.id === 'admin') === adminMode);

  const [mode, setMode] = useState('login');
  const [role, setRole] = useState(adminMode ? 'admin' : 'siswa');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [lupaSandi, setLupaSandi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lockUntil, setLockUntil] = useState(0); // waktu (ms) tombol login boleh dipakai lagi
  const [sisa, setSisa] = useState(0); // sisa detik hitung mundur

  useEffect(() => {
    if (!lockUntil) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000));
      setSisa(left);
      if (!left) {
        setLockUntil(0);
        setError('');
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [lockUntil]);
  const terkunci = mode === 'login' && lockUntil > 0;
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const pwRules = {
    len: password.length >= 8,
    up: /[A-Z]/.test(password),
    num: /[0-9]/.test(password),
  };

  const fillDemo = (demoRole) => {
    setMode('login');
    setRole(demoRole);
    setEmail(DEMO[demoRole].email);
    setPassword(DEMO[demoRole].password);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'reset') {
        const res = await api('/api/auth/reset-password', {
          method: 'POST',
          body: { email: email.trim(), name: name.trim(), password },
        });
        setMode('login');
        setPassword('');
        setLupaSandi(false);
        setInfo(res.message);
        return;
      }
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email: email.trim(), password, role }
          : { name: name.trim(), email: email.trim(), password, role, admin_code: role !== 'siswa' ? adminCode : undefined };
      const data = await api(endpoint, { method: 'POST', body });
      setToken(data.token);
      await refreshUser();
      navigate('/app');
    } catch (err) {
      setError(err.message);
      if (mode === 'login' && err.data?.retryAfter) setLockUntil(Date.now() + err.data.retryAfter * 1000);
      if (mode === 'login') setLupaSandi(Boolean(err.data?.lupaSandi));
    } finally {
      setBusy(false);
    }
  };

  const activeRoleObj = ROLES.find((r) => r.id === role);

  // Sudah masuk: tidak perlu melihat form login lagi
  if (user) return <Navigate to="/app" replace />;

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden">
      {/* Ambient Background Blobs */}
      <div className="pointer-events-none absolute -top-28 -left-28 w-96 h-96 rounded-full bg-tealbrand-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 w-96 h-96 rounded-full bg-amberbrand-100/80 blur-3xl" />

      <div className="relative z-10 w-full max-w-5xl bg-white rounded-[2rem] shadow-2xl shadow-navy/10 border border-[#EAE3D5] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Visual Showcase */}
        <div className="lg:col-span-6 bg-gradient-to-br from-tealbrand-700 via-tealbrand-600 to-navy p-7 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-14 -top-14 w-56 h-56 rounded-full bg-white/10" />
          <div className="absolute -left-12 bottom-10 w-40 h-40 rounded-full bg-amberbrand-400/15" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-tealbrand-50/90 hover:text-white transition">
                <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
              </Link>
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-semibold">
                AI Bahasa Arab
              </span>
            </div>

            <div className="mt-8">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">QalaMu</h1>
              <p className="text-sm text-tealbrand-50/90 mt-2.5 leading-relaxed max-w-md">
                Asisten koreksi tulisan tangan Bahasa Arab berbasis AI. Periksa harakat, bentuk huruf, sambung huruf, dan ejaan, dengan validasi guru untuk siswa.
              </p>
            </div>

            {/* Preview Card with Hero Illustration */}
            <div className="mt-7 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 shadow-lg">
              <div className="relative h-40 sm:h-48 rounded-xl overflow-hidden bg-cream">
                <img
                  src="/assets/hero-qalamu.jpg"
                  alt="Ilustrasi QalaMu"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-3 bottom-3 bg-white/95 backdrop-blur-md rounded-xl p-2.5 flex items-center justify-between gap-2 shadow">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-navy truncate">Evaluasi Otomatis AI</p>
                    <p className="font-arabic text-sm text-tealbrand-700 truncate" dir="rtl">
                      ذَهَبَ الطَّالِبُ إِلَى الْمَدْرَسَةِ
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-tealbrand-500 text-white font-display font-bold text-xs shrink-0">
                    Skor 92
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-7 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-tealbrand-50/80">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amberbrand-400" /> Didukung Gemini Multimodal
            </span>
            <span>Koreksi &amp; Materi</span>
          </div>
        </div>

        {/* Right Interactive Form */}
        <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center">
          {/* Mode Switcher */}
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-navy">
                {mode === 'login' ? 'Ahlan Wasahlan!' : mode === 'reset' ? 'Buat Sandi Baru' : 'Buat Akun Baru'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'reset' ? 'Isi email, nama lengkap, lalu sandi barumu' : activeRoleObj?.desc}
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-cream border border-[#E6DFD1] shrink-0">
              <button
                type="button"
                onClick={() => { setMode('login'); setPassword(''); setError(''); setInfo(''); setLupaSandi(false); }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === 'login' ? 'bg-navy text-white shadow-sm' : 'text-slate-500 hover:text-navy'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setPassword(''); setError(''); setInfo(''); setLupaSandi(false); }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === 'register' ? 'bg-navy text-white shadow-sm' : 'text-slate-500 hover:text-navy'
                }`}
              >
                Daftar
              </button>
            </div>
          </div>

          {/* Role Selector Cards */}
          {mode !== 'reset' && <div className={`grid gap-2.5 mb-5 ${adminMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {visibleRoles.map(({ id, label, icon: Icon }) => {
              const active = role === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setRole(id); setAdminCode(''); setError(''); }}
                  className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition ${
                    active
                      ? 'bg-tealbrand-50 border-tealbrand-500 text-tealbrand-700 shadow-sm'
                      : 'bg-cream/50 border-[#E6DFD1] text-slate-500 hover:border-slate-300 hover:text-navy'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-tealbrand-600' : 'text-slate-400'}`} />
                  <span className="text-[11px] font-bold leading-tight">{label}</span>
                </button>
              );
            })}
          </div>}

          {/* Form */}
          <form onSubmit={submit} className="space-y-3.5">
            {mode !== 'login' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Ahmad Fauzi"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DFD8C8] bg-cream/30 text-sm text-navy focus:outline-none focus:bg-white focus:border-tealbrand-500 focus:ring-4 focus:ring-tealbrand-500/15 transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setLupaSandi(false); setLockUntil(0); setError(''); }}
                  required
                  placeholder="nama@qalamu.id"
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DFD8C8] bg-cream/30 text-sm text-navy focus:outline-none focus:bg-white focus:border-tealbrand-500 focus:ring-4 focus:ring-tealbrand-500/15 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{mode === 'reset' ? 'Kata Sandi Baru' : 'Kata Sandi'}</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Minimal 8 karakter"
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-[#DFD8C8] bg-cream/30 text-sm text-navy focus:outline-none focus:bg-white focus:border-tealbrand-500 focus:ring-4 focus:ring-tealbrand-500/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label="Lihat atau sembunyikan kata sandi"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-tealbrand-600 hover:bg-tealbrand-50 transition"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {mode !== 'login' && (
                <div className="flex flex-wrap gap-3 mt-2 text-[11px]">
                  {[
                    { ok: pwRules.len, label: 'Min. 8 karakter' },
                    { ok: pwRules.up, label: '1 huruf besar' },
                    { ok: pwRules.num, label: '1 angka' },
                  ].map((r) => (
                    <span
                      key={r.label}
                      className={`inline-flex items-center gap-1 ${r.ok ? 'text-tealbrand-600 font-semibold' : 'text-slate-400'}`}
                    >
                      <CheckCircle2 className="w-3 h-3" /> {r.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {mode === 'register' && role !== 'siswa' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode {role === 'admin' ? 'Admin' : 'Guru'}</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    required
                    placeholder={`Masukkan kode verifikasi ${role}`}
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DFD8C8] bg-cream/30 text-sm text-navy focus:outline-none focus:bg-white focus:border-tealbrand-500 focus:ring-4 focus:ring-tealbrand-500/15 transition"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {error}
              </div>
            )}

            {info && (
              <div className="p-3 rounded-xl bg-tealbrand-50 border border-tealbrand-500 text-xs text-tealbrand-700 font-medium">
                {info}
              </div>
            )}

            {mode === 'login' && (
              <button
                type="button"
                onClick={() => { setMode('reset'); setPassword(''); setName(''); setError(''); }}
                className="w-full text-sm font-bold text-tealbrand-700 underline cursor-pointer"
              >
                Lupa Sandi?
              </button>
            )}

            <button
              disabled={busy || terkunci}
              type="submit"
              className={`w-full h-11 rounded-xl text-white text-sm font-semibold transition ${
                terkunci
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-tealbrand-600 to-tealbrand-500 hover:from-tealbrand-700 hover:to-tealbrand-600 shadow-lg shadow-tealbrand-500/25 disabled:opacity-60 cursor-pointer'
              }`}
            >
              {terkunci ? `Coba lagi dalam ${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}` : busy ? 'Memproses...' : mode === 'reset' ? 'Simpan Sandi Baru' : mode === 'login' ? `Masuk sebagai ${activeRoleObj?.label}` : `Daftar sebagai ${activeRoleObj?.label}`}
            </button>
          </form>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => { setMode('login'); setPassword(''); setError(''); }}
              className="mt-3 text-xs font-semibold text-slate-500 hover:text-navy cursor-pointer"
            >
              Kembali ke Masuk
            </button>
          )}

          {/* Quick Demo Fill */}
          {mode === 'login' && SHOW_DEMO && (
            <div className="mt-6 pt-5 border-t border-[#F0EAE0]">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5 text-center">
                Isi Cepat Akun Demo
              </p>
              <div className={`grid gap-2 ${adminMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
                {adminMode ? (
                  <button
                    type="button"
                    onClick={() => fillDemo('admin')}
                    className="py-1.5 px-2 rounded-xl bg-cream hover:bg-slate-100 border border-[#E6DFD1] text-[11px] font-semibold text-navy transition"
                  >
                    Demo Admin
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => fillDemo('siswa')}
                      className="py-1.5 px-2 rounded-xl bg-cream hover:bg-tealbrand-50 border border-[#E6DFD1] text-[11px] font-semibold text-navy hover:text-tealbrand-700 transition"
                    >
                      Demo Siswa
                    </button>
                    <button
                      type="button"
                      onClick={() => fillDemo('guru')}
                      className="py-1.5 px-2 rounded-xl bg-cream hover:bg-amberbrand-100 border border-[#E6DFD1] text-[11px] font-semibold text-navy transition"
                    >
                      Demo Guru
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}