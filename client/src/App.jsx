import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  ScanLine,
  Clock,
  Video,
  BookOpen,
  User,
  Users,
  Shield,
  KeyRound,
  ClipboardCheck,
  Award,
  Bot,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Koreksi from './pages/Koreksi';
import Riwayat from './pages/Riwayat';
import Profil from './pages/Profil';
import KelasVideo from './pages/KelasVideo';
import Materi from './pages/Materi';
import GuruPanel from './pages/GuruPanel';
import Validasi from './pages/Validasi';
import RekapValidasi from './pages/RekapValidasi';
import NilaiAkhir from './pages/NilaiAkhir';
import AdminPanel from './pages/AdminPanel';
import ApiKeyGemini from './pages/ApiKeyGemini';
import Advisor from './pages/Advisor';

const ROLE_LABEL = { siswa: 'Siswa', guru: 'Guru', admin: 'Admin' };

function SinglePageWorkspace() {
  const { user, loading } = useAuth();
  // Menu aktif disimpan di alamat (/app/koreksi, dst.) agar bertahan saat refresh dan tombol Kembali berfungsi
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const tab = pathname.split('/')[2] || 'dashboard';
  const [mobileMenu, setMobileMenu] = useState(false);

  if (loading) {
    return <div className="min-h-screen grid place-items-center text-sm text-slate-500 bg-cream">Memuat QalaMu...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;

  const isGuru = user.role === 'guru' || user.role === 'admin';
  const isAdmin = user.role === 'admin';

  const menus = [
    { id: 'dashboard', label: 'Beranda', icon: Home, show: true },
    { id: 'koreksi', label: 'Koreksi Tulisan', icon: ScanLine, show: true },
    { id: 'nilai', label: 'Nilai Akhir', icon: Award, show: user.role === 'siswa' },
    { id: 'riwayat', label: 'Riwayat', icon: Clock, show: true },
    { id: 'materi', label: 'Materi', icon: BookOpen, show: true },
    { id: 'video', label: 'Kelas Video', icon: Video, show: true },
    { id: 'advisor', label: 'AI Advisor', icon: Bot, show: true },
    { id: 'guru', label: 'Pantau Siswa', icon: Users, show: isGuru },
    { id: 'validasi', label: 'Validasi Koreksi', icon: ClipboardCheck, show: user.role === 'guru' },
    { id: 'rekap', label: 'Rekap Validasi', icon: ClipboardCheck, show: isAdmin },
    { id: 'admin', label: 'Kelola Akun', icon: Shield, show: isAdmin },
    { id: 'apikey', label: 'API Key Gemini', icon: KeyRound, show: true },
    { id: 'profil', label: 'Profil & Laporan', icon: User, show: true },
  ].filter((m) => m.show);

  const activeMenu = menus.find((m) => m.id === tab);
  // Alamat tak dikenal atau menu milik peran lain dikembalikan ke Beranda
  if (!activeMenu) return <Navigate to="/app" replace />;

  const selectTab = (id) => {
    navigate(id === 'dashboard' ? '/app' : `/app/${id}`);
    setMobileMenu(false);
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white border-b border-[#EAE3D5] px-4 h-14 flex items-center justify-between">
        <span className="font-display text-lg font-bold text-tealbrand-700">QalaMu</span>
        <button
          type="button"
          onClick={() => setMobileMenu(!mobileMenu)}
          className="w-9 h-9 rounded-xl bg-cream border border-[#EAE3D5] flex items-center justify-center text-navy"
          aria-label="Toggle menu"
        >
          {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Backdrop Mobile */}
      {mobileMenu && (
        <div onClick={() => setMobileMenu(false)} className="fixed inset-0 bg-navy/40 z-30 md:hidden" />
      )}

      {/* Sidebar Kiri */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen overflow-y-auto overscroll-contain w-64 shrink-0 bg-white border-r border-[#EAE3D5] flex flex-col justify-between p-5 transition-transform duration-200 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Brand */}
          <div className="flex items-center gap-2.5 px-2 pb-5 border-b border-[#F0EAE0]">
            <span className="w-9 h-9 rounded-xl bg-tealbrand-50 border border-tealbrand-100 flex items-center justify-center">
              <svg className="w-5 h-5" viewBox="0 0 100 110" fill="none" stroke="#1E9B87" strokeWidth="7" strokeLinecap="round">
                <rect x="10" y="8" width="80" height="80" rx="40" />
                <rect x="24" y="22" width="52" height="52" rx="26" stroke="#F2B138" />
                <path d="M60 66l22 28" />
              </svg>
            </span>
            <div>
              <span className="font-display text-lg font-bold text-tealbrand-700 block leading-none">QalaMu</span>
              <span className="text-[11px] text-slate-400">Bahasa Arab AI</span>
            </div>
          </div>

          {/* User Badge */}
          <div className="mt-4 p-3 rounded-2xl bg-cream border border-[#EAE3D5]">
            <p className="font-display text-sm font-bold text-navy truncate">{user.username || user.name}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-tealbrand-50 text-tealbrand-700 text-[11px] font-semibold">
              {ROLE_LABEL[user.role] || user.role}
            </span>
          </div>

          {/* Menu List */}
          <nav className="mt-5 space-y-1">
            {menus.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition ${
                    active
                      ? 'bg-tealbrand-500 text-white font-semibold shadow-sm'
                      : 'text-slate-600 hover:bg-cream hover:text-navy font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
                            );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content Area (Single Page) */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 max-w-5xl">
        <div className="mb-6 pb-4 border-b border-[#EAE3D5] flex items-center justify-between">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-navy">{activeMenu.label}</h1>
          <span className="text-xs text-slate-400 hidden sm:inline">QalaMu Workspace</span>
        </div>
        
        {tab === 'dashboard' && <Dashboard onNavigate={selectTab} />}
        {tab === 'koreksi' && <Koreksi />}
        {tab === 'nilai' && user.role === 'siswa' && <NilaiAkhir />}
        {tab === 'riwayat' && <Riwayat />}
        {tab === 'materi' && <Materi onNavigate={selectTab} />}
        {tab === 'video' && <KelasVideo />}
        {tab === 'advisor' && <Advisor />}
        {tab === 'guru' && isGuru && <GuruPanel />}
        {tab === 'validasi' && user.role === 'guru' && <Validasi />}
        {tab === 'rekap' && isAdmin && <RekapValidasi />}
        {tab === 'admin' && isAdmin && <AdminPanel />}
        {tab === 'apikey' && <ApiKeyGemini />}
        {tab === 'profil' && <Profil />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/app/*" element={<SinglePageWorkspace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}