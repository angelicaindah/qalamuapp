import { useEffect, useState } from 'react';
import { Pencil, Search, Clock, Video, Users, Shield, Sparkles, BookOpen, Bot } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLE_LABEL = { siswa: 'Siswa', guru: 'Guru', admin: 'Admin' };

export default function Dashboard({ onNavigate }) {
  const { user } = useAuth();
  const [rem, setRem] = useState(null);

  useEffect(() => {
    api('/api/reminder/today').then(setRem).catch(() => {});
  }, []);

  const isGuru = user?.role === 'guru' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-tealbrand-600 via-tealbrand-500 to-tealbrand-700 p-6 sm:p-8 text-white shadow-sm">
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10" />
        <div className="absolute right-8 -bottom-12 w-32 h-32 rounded-full bg-amberbrand-400/20" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Workspace {ROLE_LABEL[user?.role] || user?.role}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
            Assalamu&apos;alaikum, {user?.username || user?.name}!
          </h2>
          <p className="text-sm text-tealbrand-50/90 mt-2 max-w-xl">
            {isAdmin
              ? 'Kelola akun siswa, guru, dan pantau seluruh aktivitas pembelajaran QalaMu dari satu tempat.'
              : isGuru
                ? 'Pantau progres tulisan Arab siswa dan kelola materi Kelas Video dengan mudah.'
                : 'Tulis, pindai, dan tingkatkan kemampuan Bahasa Arabmu bersama koreksi AI QalaMu.'}
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <button
              type="button"
              onClick={() => onNavigate(isAdmin ? 'admin' : isGuru ? 'guru' : 'koreksi')}
              className="px-5 py-2.5 rounded-xl bg-amberbrand-400 hover:bg-amberbrand-500 text-navy text-xs sm:text-sm font-bold transition"
            >
              {isAdmin ? 'Kelola Pengguna →' : isGuru ? 'Pantau Siswa →' : 'Mulai Koreksi Tulisan →'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('video')}
              className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold transition"
            >
              Buka Kelas Video
            </button>
          </div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div>
        <h3 className="font-display text-sm font-bold text-navy mb-3">Menu Akses Cepat</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('koreksi')}
            className="bg-white border border-[#EAE3D5] hover:border-tealbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
          >
            <span className="w-10 h-10 rounded-xl bg-tealbrand-50 text-tealbrand-600 flex items-center justify-center">
              <Pencil className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-navy">Koreksi Tulisan</p>
              <p className="text-[11px] text-slate-500">Pindai foto tulisan Arab</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('riwayat')}
            className="bg-white border border-[#EAE3D5] hover:border-tealbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
          >
            <span className="w-10 h-10 rounded-xl bg-amberbrand-100 text-amberbrand-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-navy">Riwayat</p>
              <p className="text-[11px] text-slate-500">Arsip koreksi &amp; nilai</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('materi')}
            className="bg-white border border-[#EAE3D5] hover:border-tealbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
          >
            <span className="w-10 h-10 rounded-xl bg-tealbrand-50 text-tealbrand-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-navy">Materi</p>
              <p className="text-[11px] text-slate-500">Bab belajar &amp; kuis</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('video')}
            className="bg-white border border-[#EAE3D5] hover:border-tealbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
          >
            <span className="w-10 h-10 rounded-xl bg-navy/5 text-navy flex items-center justify-center">
              <Video className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-navy">Kelas Video</p>
              <p className="text-[11px] text-slate-500">Materi pembelajaran</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profil')}
            className="bg-white border border-[#EAE3D5] hover:border-tealbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
          >
            <span className="w-10 h-10 rounded-xl bg-tealbrand-50 text-tealbrand-600 flex items-center justify-center">
              <Search className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-navy">Laporan Skor</p>
              <p className="text-[11px] text-slate-500">Statistik per kategori</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="bg-white border border-[#EAE3D5] hover:border-tealbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
          >
            <span className="w-10 h-10 rounded-xl bg-amberbrand-100 text-amberbrand-600 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-navy">AI Advisor</p>
              <p className="text-[11px] text-slate-500">Tanya seputar aplikasi</p>
            </div>
          </button>

          {isGuru && (
            <button
              type="button"
              onClick={() => onNavigate('guru')}
              className="bg-amberbrand-100/60 border border-amberbrand-400/50 hover:border-amberbrand-500 rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
            >
              <span className="w-10 h-10 rounded-xl bg-amberbrand-400 text-navy flex items-center justify-center">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-navy">Pantau Siswa</p>
                <p className="text-[11px] text-slate-600">Progres &amp; nilai siswa</p>
              </div>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="bg-navy/5 border border-navy/20 hover:border-navy rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left transition"
            >
              <span className="w-10 h-10 rounded-xl bg-navy text-white flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </span>
              <div>
                <p className="font-display text-sm font-bold text-navy">Kelola Akun</p>
                <p className="text-[11px] text-slate-600">Atur role &amp; pengguna</p>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Pengingat Harian */}
      {rem && (
        <div className="bg-white rounded-3xl p-6 border border-[#EAE3D5] text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-amberbrand-400/90 text-navy text-xs font-bold mb-4">
            Pengingat Hari Ini
          </span>
          <p className="font-arabic text-2xl sm:text-3xl text-navy leading-loose" dir="rtl">{rem.arabic}</p>
          <p className="text-xs font-semibold text-tealbrand-700 mt-3">{rem.latin}</p>
          <p className="text-xs text-slate-500 mt-1.5 max-w-xl mx-auto">&ldquo;{rem.translation}&rdquo;</p>
        </div>
      )}
    </div>
  );
}
