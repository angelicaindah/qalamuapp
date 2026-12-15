import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, Play, Camera, Search, Check } from 'lucide-react';

const aspects = {
  nahwu: {
    label: "Nahwu (I'rab & Huruf Jar)",
    score: 'Skor 92',
    wrong: 'الْمَدْرَسَةُ',
    correct: 'الْمَدْرَسَةِ',
    sentence: 'ذَهَبَ الطَّالِبُ إِلَى الْمَدْرَسَةِ صَبَاحًا',
    category: 'Nahwu (Jar-Majrur)',
    explanation: 'Kata setelah huruf jar "إِلَى" wajib berharakat kasrah (majrur), bukan dhammah.',
  },
  harakat: {
    label: 'Harakat & Panjang Pendek (Mad)',
    score: 'Skor 88',
    wrong: 'كِتَبٌ',
    correct: 'كِتَابٌ',
    sentence: 'هٰذَا كِتَابٌ مُفِيدٌ لِلطُّلَّابِ',
    category: 'Harakat & Mad',
    explanation: 'Huruf ta (ت) pada kata "كِتَابٌ" diikuti alif mad sehingga dibaca panjang dua harakat.',
  },
  imla: {
    label: "Imla' (Titik Huruf & Ta Marbutah)",
    score: 'Skor 84',
    wrong: 'الرساله',
    correct: 'الرِّسَالَةُ',
    sentence: 'كَتَبَ أَحْمَدُ الرِّسَالَةَ بِالْقَلَمِ',
    category: "Imla' (Ta Marbutah)",
    explanation: "Akhiran kata benda muannats memakai ta marbutah (ة) dengan dua titik di atas, bukan ha (ه).",
  },
  sharaf: {
    label: 'Sharaf (Perubahan Bentuk Kata)',
    score: 'Skor 90',
    wrong: 'يَكْتُبُونَ الطَّالِبُ',
    correct: 'يَكْتُبُ الطَّالِبُ',
    sentence: 'يَكْتُبُ الطَّالِبُ الدَّرْسَ فِي الدَّفْتَرِ',
    category: "Sharaf (Kesesuaian Fi'il)",
    explanation: 'Jika fi\'il berada di depan fa\'il tunggal, gunakan bentuk mufrad "يَكْتُبُ" tanpa wawu jama\'.',
  },
};

const reminders = [
  {
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ',
    latin: 'Man salaka thariqan yaltamisu fihi ilman sahhalallahu lahu thariqan ilal jannah',
    translation: '"Barang siapa menempuh jalan untuk mencari ilmu, maka Allah akan mudahkan baginya jalan menuju surga."',
  },
  {
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    latin: 'Khairukum man ta’allamal Qur’ana wa ‘allamahu',
    translation: '"Sebaik-baik kalian adalah orang yang belajar Al-Qur’an dan mengajarkannya."',
  },
  {
    arabic: 'قَيِّدُوا الْعِلْمَ بِالْكِتَابِ',
    latin: 'Qayyidul ‘ilma bil kitab',
    translation: '"Ikatlah ilmu itu dengan menuliskannya."',
  },
];

const videos = [
  {
    id: 'dQw4w9WgXcQ',
    arab: 'الْحَرَكَاتُ وَالْمَدُّ',
    level: 'Tingkat Pemula',
    title: 'Dasar Harakat & Panjang Pendek (Mad)',
    desc: 'Pahami peletakan fathah, kasrah, dhammah, dan sukun agar tulisan mudah dibaca.',
    gradient: 'from-tealbrand-700 to-navy',
  },
  {
    id: 'aqz-KE-bpKQ',
    arab: 'هَمْزَةُ الْوَصْلِ',
    level: "Kaidah Imla'",
    title: "Hamzah Washal vs Hamzah Qatha'",
    desc: 'Trik praktis membedakan penulisan hamzah di awal kata benda dan kata kerja.',
    gradient: 'from-navy to-tealbrand-800',
  },
  {
    id: 'M7lc1UVf-VE',
    arab: 'الْإِمْلَاءُ الْيَوْمِيُّ',
    level: 'Praktik Langsung',
    title: "Latihan Imla' Kalimat Sehari-hari",
    desc: 'Latihan dikte kalimat pendek dan pengecekan harakat akhir sesuai kaidah nahwu.',
    gradient: 'from-tealbrand-600 to-tealbrand-800',
  },
];

const faqs = [
  {
    q: 'Bagaimana cara kerja koreksi tulisan di QalaMu?',
    a: 'Cukup foto tulisan tangan Bahasa Arab dari buku atau kertas menggunakan kamera/galeri. QalaMu memproses gambar dengan AI multimodal untuk membaca huruf dan harakat, lalu menampilkan skor serta detail perbaikannya.',
  },
  {
    q: 'Kesalahan apa saja yang bisa dideteksi?',
    a: "QalaMu memeriksa 4 aspek utama: ketepatan harakat & mad, kaidah penulisan imla' (titik huruf, hamzah, ta marbutah), tata bahasa nahwu (i'rab), dan bentuk kata sharaf.",
  },
  {
    q: 'Apa perbedaan akun Pengguna dan Admin?',
    a: 'Akun Pengguna berfokus pada koreksi tulisan, riwayat, laporan peningkatan, dan menonton Kelas Video. Akun Admin memiliki akses tambahan untuk mengunggah dan mengelola materi Kelas Video.',
  },
  {
    q: 'Apakah bisa dipakai lewat HP maupun laptop?',
    a: 'Ya, tampilan QalaMu dibangun dengan Tailwind CSS yang responsif untuk layar ponsel, tablet, maupun desktop.',
  },
];

export default function Landing() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeAspect, setActiveAspect] = useState('nahwu');
  const [remIdx, setRemIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeVideo, setActiveVideo] = useState(null);

  const sim = aspects[activeAspect];
  const rem = reminders[remIdx];

  return (
    <div className="min-h-screen bg-cream text-navy font-sans antialiased">
      {/* Video Modal */}
      {activeVideo && (
        <div
          onClick={(e) => e.target === e.currentTarget && setActiveVideo(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-navy/90 backdrop-blur-sm p-5"
        >
          <button
            type="button"
            onClick={() => setActiveVideo(null)}
            aria-label="Tutup video"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-full max-w-3xl rounded-2xl overflow-hidden bg-black shadow-2xl">
            <iframe
              className="w-full aspect-video border-0"
              src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?autoplay=1&rel=0`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              title={activeVideo.title}
            />
          </div>
          <p className="text-white text-sm font-medium mt-3 text-center max-w-3xl">{activeVideo.title}</p>
        </div>
      )}

      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-cream/90 backdrop-blur-md border-b border-[#EAE3D5]/80">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#beranda" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-tealbrand-50 border border-tealbrand-100 flex items-center justify-center">
              <svg className="w-5 h-5" viewBox="0 0 100 110" fill="none" stroke="#1E9B87" strokeWidth="7" strokeLinecap="round">
                <rect x="10" y="8" width="80" height="80" rx="40" />
                <rect x="24" y="22" width="52" height="52" rx="26" stroke="#F2B138" />
                <path d="M60 66l22 28" />
              </svg>
            </span>
            <span className="font-display text-xl font-bold text-tealbrand-700 tracking-tight">QalaMu</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#beranda" className="hover:text-tealbrand-600 transition">Beranda</a>
            <a href="#simulasi" className="hover:text-tealbrand-600 transition">Simulasi AI</a>
            <a href="#fitur" className="hover:text-tealbrand-600 transition">Fitur</a>
            <a href="#video" className="hover:text-tealbrand-600 transition">Kelas Video</a>
            <a href="#faq" className="hover:text-tealbrand-600 transition">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              Mulai Gratis
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menu navigasi"
              className="md:hidden w-9 h-9 rounded-xl bg-white border border-[#EAE3D5] text-navy flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden bg-white border-b border-[#EAE3D5] px-5 py-4 space-y-2.5 text-sm font-medium text-slate-700">
            <a href="#beranda" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-tealbrand-600">Beranda</a>
            <a href="#simulasi" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-tealbrand-600">Simulasi AI</a>
            <a href="#fitur" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-tealbrand-600">Fitur</a>
            <a href="#video" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-tealbrand-600">Kelas Video</a>
            <a href="#faq" onClick={() => setMobileOpen(false)} className="block py-1 hover:text-tealbrand-600">FAQ</a>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="beranda" className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-tealbrand-50 border border-tealbrand-100 text-tealbrand-700 text-xs font-semibold mb-5">
                <span className="w-2 h-2 rounded-full bg-tealbrand-500" />
                Platform Koreksi Tulisan Bahasa Arab Berbasis AI
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-navy leading-[1.15] tracking-tight">
                Koreksi Tulisan Bahasa Arab Lebih <span className="text-tealbrand-600">Cepat &amp; Akurat</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-5 leading-relaxed max-w-xl">
                Cukup foto tulisan tangan Arabmu dari kamera atau galeri. QalaMu membaca harakat, memeriksa kaidah imla&apos;, nahwu, dan sharaf, lalu menampilkan perbaikan lengkap beserta penjelasannya.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mt-7">
                <a
                  href="#simulasi"
                  className="px-6 py-3 rounded-xl bg-amberbrand-400 hover:bg-amberbrand-500 text-navy text-sm font-bold shadow-md transition"
                >
                  Coba Simulasi Koreksi
                </a>
                <Link
                  to="/login"
                  className="px-6 py-3 rounded-xl bg-white hover:bg-sand/60 border border-[#DFD8C8] text-navy text-sm font-semibold transition"
                >
                  Masuk ke Aplikasi →
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-9 pt-7 border-t border-[#EAE3D5] max-w-md">
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-navy">4 Aspek</p>
                  <p className="text-xs text-slate-500 mt-0.5">Harakat, Imla&apos;, Nahwu, Sharaf</p>
                </div>
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-tealbrand-600">&lt; 5 dtk</p>
                  <p className="text-xs text-slate-500 mt-0.5">Analisis Foto Instan</p>
                </div>
                <div>
                  <p className="font-display text-xl sm:text-2xl font-bold text-navy">100%</p>
                  <p className="text-xs text-slate-500 mt-0.5">Gratis untuk Belajar</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl overflow-hidden bg-white p-3 shadow-sm border border-[#EAE3D5]">
                <img
                  src="/assets/hero-qalamu.jpg"
                  alt="Ilustrasi QalaMu Pena Kaligrafi dan Arsitektur Islami"
                  className="w-full h-auto rounded-2xl object-cover"
                />
                <div className="mt-3 sm:mt-0 sm:absolute sm:bottom-6 sm:left-6 sm:right-6 bg-white/95 backdrop-blur-md rounded-2xl p-3.5 shadow-lg border border-[#EAE3D5] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-xl bg-tealbrand-500 text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      92
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy truncate">Hampir Sempurna · 4/5 Kata Tepat</p>
                      <p className="font-arabic text-base text-tealbrand-700 truncate" dir="rtl">
                        ذَهَبَ الطَّالِبُ إِلَى الْمَدْرَسَةِ
                      </p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 text-[11px] font-semibold shrink-0">
                    Terverifikasi AI
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Simulasi Interaktif */}
      <section id="simulasi" className="py-14 sm:py-20 bg-white/60 border-y border-[#EAE3D5]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-tealbrand-600">Simulasi Interaktif</span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy mt-1">
                Lihat Bagaimana QalaMu Mengoreksi Tulisanmu
              </h2>
            </div>
            <p className="text-sm text-slate-500 max-w-md">
              Pilih salah satu aspek penilaian di bawah untuk melihat contoh kesalahan tulisan Arab dan saran perbaikannya secara langsung.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-[#EAE3D5]">
              <div className="rounded-2xl bg-amberbrand-400/90 px-4 py-3 flex items-center justify-between gap-2 mb-5">
                <span className="text-xs sm:text-sm font-bold text-navy">✨ Mode Pemeriksaan AI Multimodal</span>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-navy text-white">{sim.score}</span>
              </div>

              <div className="space-y-2.5">
                {Object.entries(aspects).map(([key, item]) => {
                  const active = key === activeAspect;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveAspect(key)}
                      className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm transition ${
                        active
                          ? 'bg-tealbrand-500 text-white font-semibold shadow-sm'
                          : 'bg-cream hover:bg-sand/70 text-navy font-medium'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className={`text-xs ${active ? 'opacity-90' : 'text-slate-500'}`}>
                        {active ? 'Aktif · Lihat contoh' : 'Klik untuk cek'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 rounded-2xl bg-cream border border-[#EAE3D5] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-tealbrand-50 text-tealbrand-700">
                    {sim.category}
                  </span>
                  <span className="font-arabic text-base text-slate-500" dir="rtl">
                    {sim.sentence}
                  </span>
                </div>
                <div
                  className="flex items-center justify-center gap-4 bg-white rounded-xl py-3 px-4 border border-[#EAE3D5] font-arabic text-2xl sm:text-3xl"
                  dir="rtl"
                >
                  <span className="text-red-600 line-through">{sim.wrong}</span>
                  <span className="text-slate-400 text-base">←</span>
                  <span className="text-tealbrand-700 font-bold">{sim.correct}</span>
                </div>
                <p className="text-xs text-slate-600 mt-3 leading-relaxed">{sim.explanation}</p>
              </div>

              <div className="mt-5 rounded-2xl bg-navy text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs sm:text-sm text-slate-200">Ingin koreksi foto tulisanmu sendiri?</span>
                <Link to="/login" className="text-xs font-bold text-amberbrand-400 hover:underline">
                  Buka Pemindai Kamera →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-[#EAE3D5] text-center">
                <span className="inline-block px-3.5 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 text-xs font-semibold mb-4">
                  Pengingat Harian QalaMu
                </span>
                <div className="font-arabic text-2xl sm:text-3xl text-navy leading-loose" dir="rtl">
                  {rem.arabic}
                </div>
                <p className="text-xs font-semibold text-tealbrand-700 mt-3">{rem.latin}</p>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{rem.translation}</p>
                <button
                  type="button"
                  onClick={() => setRemIdx((remIdx + 1) % reminders.length)}
                  className="mt-5 w-full py-3 rounded-xl bg-navy hover:bg-slate-800 text-white text-xs font-semibold transition"
                >
                  Ganti Kutipan Harian ↻
                </button>
              </div>

              <div className="bg-white rounded-3xl p-5 border border-[#EAE3D5] space-y-3">
                <div className="flex items-center justify-between text-xs pb-2.5 border-b border-[#F0EAE0]">
                  <span className="font-semibold text-tealbrand-700">Rutinitas Belajar</span>
                  <span className="text-slate-400">Rekomendasi</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-navy">Latihan Menulis &amp; Pindai</span>
                  <span className="font-bold text-tealbrand-600">15 Menit / Hari</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-navy">Review Riwayat &amp; Skor</span>
                  <span className="font-bold text-navy">Setiap Pekan</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-16 sm:space-y-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-[#EAE3D5]">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-tealbrand-50 p-4 text-center">
                    <div className="w-10 h-10 mx-auto rounded-xl bg-tealbrand-500 text-white flex items-center justify-center mb-2">
                      <Camera className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-navy">1. Pindai</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Kamera / Galeri</p>
                  </div>
                  <div className="rounded-2xl bg-amberbrand-100/70 p-4 text-center">
                    <div className="w-10 h-10 mx-auto rounded-xl bg-amberbrand-500 text-white flex items-center justify-center mb-2">
                      <Search className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-navy">2. Analisis</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">OCR Harakat AI</p>
                  </div>
                  <div className="rounded-2xl bg-sand/70 p-4 text-center">
                    <div className="w-10 h-10 mx-auto rounded-xl bg-navy text-white flex items-center justify-center mb-2">
                      <Check className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-navy">3. Perbaiki</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Skor &amp; Saran</p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl bg-cream p-4 border border-[#EAE3D5] flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">Didukung model multimodal terbaru</span>
                  <span className="font-bold text-tealbrand-700">Gemini 2.5 Flash</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <span className="inline-block px-3 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 text-xs font-semibold mb-3">
                Dirancang untuk Pelajar &amp; Pengajar
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy leading-snug">
                Deteksi Harakat &amp; Tata Bahasa dalam Satu Kali Foto
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-3.5 leading-relaxed">
                Tidak perlu mengetik ulang di keyboard Arab. Ambil foto catatan di buku tulismu atau unggah foto lewat galeri—QalaMu otomatis menandai bagian yang perlu diperbaiki beserta alasannya.
              </p>
              <Link
                to="/login"
                className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-tealbrand-50 hover:bg-tealbrand-100 text-tealbrand-700 text-xs font-bold transition"
              >
                Coba Koreksi Sekarang →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <span className="inline-block px-3 py-1 rounded-full bg-amberbrand-100 text-amberbrand-600 text-xs font-semibold mb-3">
                Laporan Peningkatan
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy leading-snug">
                Pantau Perkembangan Skor di Setiap Kategori
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-3.5 leading-relaxed">
                Setiap hasil koreksi tersimpan rapi di Riwayat dan dirangkum dalam grafik skor rata-rata. Kamu bisa melihat aspek mana yang sudah kuat dan mana yang masih perlu latihan tambahan.
              </p>
              <Link
                to="/login"
                className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-navy hover:bg-slate-800 text-white text-xs font-bold transition"
              >
                Lihat Dashboard Profil →
              </Link>
            </div>
            <div className="lg:col-span-6">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-[#EAE3D5]">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-slate-500">Rata-rata Skor Mingguan</p>
                    <p className="font-display text-2xl font-bold text-navy">
                      86.5 <span className="text-xs font-semibold text-tealbrand-600">+8% pekan ini</span>
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-tealbrand-50 text-tealbrand-700 text-xs font-semibold">
                    Sangat Baik
                  </span>
                </div>
                <div className="space-y-3.5">
                  {[
                    { name: 'Sharaf', pct: '91%', color: 'bg-tealbrand-500', text: 'text-tealbrand-700' },
                    { name: 'Harakat', pct: '88%', color: 'bg-tealbrand-500', text: 'text-tealbrand-700' },
                    { name: 'Nahwu', pct: '85%', color: 'bg-amberbrand-400', text: 'text-amberbrand-600' },
                    { name: "Imla'", pct: '82%', color: 'bg-navy', text: 'text-navy' },
                  ].map((item) => (
                    <div key={item.name}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>{item.name}</span>
                        <span className={item.text}>{item.pct}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-cream overflow-hidden">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: item.pct }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Kelas Video */}
      <section id="video" className="py-16 sm:py-20 bg-white/70 border-y border-[#EAE3D5]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-tealbrand-600">Kelas Video QalaMu</span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy mt-1">Materi Pembelajaran Terkurasi</h2>
            </div>
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-tealbrand-500 hover:bg-tealbrand-600 text-white text-xs font-semibold transition"
            >
              Lihat Semua Video
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {videos.map((v) => (
              <article
                key={v.id}
                onClick={() => setActiveVideo(v)}
                className="group bg-white rounded-3xl overflow-hidden border border-[#EAE3D5] shadow-sm cursor-pointer hover:-translate-y-1 transition"
              >
                <div className={`relative aspect-video bg-gradient-to-br ${v.gradient} flex items-center justify-center p-6`}>
                  <span className="font-arabic text-3xl text-white/95" dir="rtl">
                    {v.arab}
                  </span>
                  <span className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-amberbrand-400 text-navy flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>
                <div className="p-5">
                  <span className="text-[11px] font-semibold text-tealbrand-600">{v.level}</span>
                  <h3 className="font-display text-base font-bold text-navy mt-1 leading-snug">{v.title}</h3>
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed">{v.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 sm:py-20">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-tealbrand-600">Pertanyaan Umum</span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy mt-1">
              Yang Sering Ditanyakan tentang QalaMu
            </h2>
          </div>
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <div key={f.q} className="bg-white rounded-2xl border border-[#EAE3D5] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-display font-semibold text-sm sm:text-base text-navy hover:bg-cream/50 transition"
                >
                  <span>{f.q}</span>
                  <span className="text-tealbrand-600 text-lg leading-none shrink-0">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-[#F2ECE1] pt-3">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-16 sm:pb-24 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto rounded-3xl bg-navy text-white p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-52 h-52 rounded-full bg-tealbrand-500/20" />
          <div className="absolute right-16 -bottom-16 w-40 h-40 rounded-full bg-amberbrand-400/15" />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                Mulai tingkatkan kualitas tulisan Bahasa Arabmu hari ini.
              </h2>
              <p className="text-sm text-slate-300 mt-2.5 leading-relaxed">
                Daftar gratis dalam hitungan detik, unggah foto tulisan tanganmu, dan dapatkan evaluasi lengkap dari QalaMu.
              </p>
            </div>
            <Link
              to="/login"
              className="px-7 py-3.5 rounded-xl bg-amberbrand-400 hover:bg-amberbrand-500 text-navy text-sm font-bold shadow-lg shrink-0 transition"
            >
              Mulai Belajar Gratis
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#EAE3D5] py-12">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="col-span-2 md:col-span-1">
            <div className="font-display text-xl font-bold text-tealbrand-700">QalaMu</div>
            <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">
              Asisten koreksi tulisan tangan Bahasa Arab berbasis AI untuk membantu pelajar, santri, dan siswa belajar lebih percaya diri.
            </p>
          </div>
          <div>
            <h4 className="font-display font-bold text-navy mb-3">Navigasi</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li><a href="#beranda" className="hover:text-tealbrand-600">Beranda</a></li>
              <li><a href="#simulasi" className="hover:text-tealbrand-600">Simulasi AI</a></li>
              <li><a href="#fitur" className="hover:text-tealbrand-600">Fitur Utama</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-bold text-navy mb-3">Pembelajaran</h4>
            <ul className="space-y-2 text-xs text-slate-500">
              <li><a href="#video" className="hover:text-tealbrand-600">Kelas Video</a></li>
              <li><a href="#simulasi" className="hover:text-tealbrand-600">Pengingat Harian</a></li>
              <li><a href="#faq" className="hover:text-tealbrand-600">Panduan &amp; FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-bold text-navy mb-3">Akses Cepat</h4>
            <Link to="/login" className="text-xs font-semibold text-tealbrand-600 hover:underline">
              Masuk / Daftar Akun →
            </Link>
            <p className="text-[11px] text-slate-400 mt-4">© 2026 QalaMu. React + Vite + Tailwind CSS.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
