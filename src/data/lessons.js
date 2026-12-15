// Materi Bahasa Arab MI Kelas IV (mengacu pada Buku Bahasa Arab MI Kelas IV, KSKK Madrasah, Kemenag RI 2020)
// Tiap bab: ringkasan, kosakata (mufradat), dialog (hiwar), catatan kaidah, bacaan (qira'ah), dan 10 soal kuis.
// Kunci jawaban (answer) hanya dipakai di server; tidak dikirim ke siswa sebelum kuis dikumpulkan.

const q = (question, options, answer, explain) => ({ question, options, answer, explain });
const v = (ar, latin, id) => ({ ar, latin, id });

const lessons = [
  // ------------------------------------------------------------------ BAB 1
  {
    id: 1,
    title_ar: 'اَلْعُنْوَانُ',
    title_id: 'Alamat',
    summary:
      'Belajar berkenalan, menanyakan alamat rumah dan nomor telepon, serta mengenal angka 0–10 dalam bahasa Arab.',
    objectives: [
      'Melakukan percakapan sehari-hari tentang alamat dan angka 1–10.',
      'Melafalkan bacaan bahasa Arab dengan intonasi yang benar.',
      'Menjawab pertanyaan seputar alamat dalam bahasa Arab.',
      'Memahami kaidah penulisan dan pengucapan angka.',
    ],
    vocab: [
      v('بَيْتٌ', 'baitun', 'rumah'),
      v('شَارِعٌ', "syāri'un", 'jalan'),
      v('هَاتِفٌ', 'hātifun', 'telepon'),
      v('رَقْمٌ', 'raqmun', 'nomor'),
      v('عُنْوَانٌ', "'unwānun", 'alamat'),
      v('مَدْرَسَةٌ', 'madrasatun', 'sekolah'),
      v('حُكُومِيَّةٌ', 'hukūmiyyatun', 'negeri'),
      v('أَهْلِيَّةٌ', 'ahliyyatun', 'swasta'),
      v('قَرِيبٌ', 'qarībun', 'dekat'),
      v('صِفْرٌ', 'shifrun', 'nol (٠)'),
      v('وَاحِدٌ', 'wāhidun', 'satu (١)'),
      v('اثْنَانِ', 'itsnāni', 'dua (٢)'),
      v('ثَلَاثَةٌ', 'tsalātsatun', 'tiga (٣)'),
      v('أَرْبَعَةٌ', "arba'atun", 'empat (٤)'),
      v('خَمْسَةٌ', 'khamsatun', 'lima (٥)'),
      v('سِتَّةٌ', 'sittatun', 'enam (٦)'),
      v('سَبْعَةٌ', "sab'atun", 'tujuh (٧)'),
      v('ثَمَانِيَةٌ', 'tsamāniyatun', 'delapan (٨)'),
      v('تِسْعَةٌ', "tis'atun", 'sembilan (٩)'),
      v('عَشَرَةٌ', "'asyaratun", 'sepuluh (١٠)'),
    ],
    dialogue: {
      intro: 'Ali berkenalan dengan Sulaiman dan menanyakan alamat rumahnya.',
      lines: [
        { speaker: 'عَلِيٌّ', ar: 'السَّلَامُ عَلَيْكُمْ يَا سُلَيْمَانُ.', id: 'Assalamu’alaikum, wahai Sulaiman.' },
        { speaker: 'سُلَيْمَانُ', ar: 'وَعَلَيْكُمُ السَّلَامُ.', id: 'Wa’alaikumussalam.' },
        { speaker: 'عَلِيٌّ', ar: 'كَيْفَ حَالُكَ؟', id: 'Apa kabarmu?' },
        { speaker: 'سُلَيْمَانُ', ar: 'بِخَيْرٍ، وَالْحَمْدُ لِلَّهِ.', id: 'Baik, alhamdulillah.' },
        { speaker: 'عَلِيٌّ', ar: 'أَيْنَ بَيْتُكَ يَا سُلَيْمَانُ؟', id: 'Di mana rumahmu, wahai Sulaiman?' },
        { speaker: 'سُلَيْمَانُ', ar: 'بَيْتِي فِي شَارِعِ أَحْمَدَ يَانِي، رَقْمُ سَبْعَةٍ.', id: 'Rumahku di Jalan Ahmad Yani, nomor tujuh.' },
        { speaker: 'عَلِيٌّ', ar: 'كَمْ رَقْمُ هَاتِفِكَ؟', id: 'Berapa nomor teleponmu?' },
        { speaker: 'سُلَيْمَانُ', ar: 'رَقْمُ هَاتِفِي ٠٨٥٧٣٤٢١٦٩.', id: 'Nomor teleponku 085734 2169.' },
      ],
    },
    notes: [
      {
        title: 'Angka Arab 0–10',
        body: 'Angka Arab ditulis ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩ ١٠. Angka 1 dan 2 (وَاحِدٌ, اثْنَانِ) tidak diberi tambahan ة; angka 3–10 umumnya berakhiran ـةٌ (ثَلَاثَةٌ, أَرْبَعَةٌ, dst.) saat menghitung benda berjenis mudzakkar.',
      },
      {
        title: 'Pertanyaan tentang alamat',
        body: 'أَيْنَ بَيْتُكَ؟ = Di mana rumahmu? • كَمْ رَقْمُ هَاتِفِكَ؟ = Berapa nomor teleponmu? • مَا عُنْوَانُكَ؟ = Apa alamatmu?',
      },
      {
        title: 'Kata milik “ku” dan “mu”',
        body: 'Tambahan ـِي berarti “-ku”: بَيْتِي (rumahku), هَاتِفِي (teleponku). Tambahan ـكَ berarti “-mu” (laki-laki): بَيْتُكَ (rumahmu), هَاتِفُكَ (teleponmu).',
      },
    ],
    reading: {
      title: 'هَذَا عُنْوَانِي',
      ar: 'اسْمِي حَسَنٌ. أَنَا تِلْمِيذٌ فِي الْمَدْرَسَةِ الِابْتِدَائِيَّةِ الْإِسْلَامِيَّةِ الْأَهْلِيَّةِ. هَذَا بَيْتِي. بَيْتِي فِي شَارِعِ أَحْمَدَ يَانِي، رَقْمُ ثَلَاثَةٍ. بَيْتِي قَرِيبٌ مِنَ الْمَدْرَسَةِ.',
      id: 'Namaku Hasan. Aku siswa di Madrasah Ibtidaiyah Islamiyah swasta. Ini rumahku. Rumahku di Jalan Ahmad Yani, nomor tiga. Rumahku dekat dari sekolah.',
    },
    questions: [
      q('Arti kata بَيْتٌ adalah …', ['Sekolah', 'Rumah', 'Jalan', 'Telepon'], 1, 'بَيْتٌ (baitun) berarti rumah.'),
      q('Bahasa Arab dari “jalan” adalah …', ['رَقْمٌ', 'هَاتِفٌ', 'شَارِعٌ', 'عُنْوَانٌ'], 2, 'شَارِعٌ (syāri’un) berarti jalan.'),
      q('Bahasa Arab dari “telepon” adalah …', ['هَاتِفٌ', 'بَيْتٌ', 'مَدْرَسَةٌ', 'قَرِيبٌ'], 0, 'هَاتِفٌ (hātifun) berarti telepon.'),
      q('Angka ٥ dibaca …', ['ثَلَاثَةٌ', 'أَرْبَعَةٌ', 'سِتَّةٌ', 'خَمْسَةٌ'], 3, 'Angka ٥ dibaca خَمْسَةٌ (khamsatun) = lima.'),
      q('Angka tujuh dalam bahasa Arab adalah …', ['سَبْعَةٌ', 'ثَمَانِيَةٌ', 'تِسْعَةٌ', 'عَشَرَةٌ'], 0, 'سَبْعَةٌ (sab’atun) = tujuh (٧).'),
      q('Arti dari أَيْنَ بَيْتُكَ؟ adalah …', ['Siapa namamu?', 'Berapa nomor teleponmu?', 'Di mana rumahmu?', 'Apa kabarmu?'], 2, 'أَيْنَ = di mana, بَيْتُكَ = rumahmu.'),
      q('Jawaban yang tepat untuk كَيْفَ حَالُكَ؟ adalah …', ['وَعَلَيْكُمُ السَّلَامُ', 'بِخَيْرٍ، وَالْحَمْدُ لِلَّهِ', 'بَيْتِي قَرِيبٌ', 'رَقْمُ سَبْعَةٍ'], 1, 'كَيْفَ حَالُكَ؟ (apa kabarmu?) dijawab بِخَيْرٍ، وَالْحَمْدُ لِلَّهِ (baik, alhamdulillah).'),
      q('Jawaban untuk salam السَّلَامُ عَلَيْكُمْ adalah …', ['صَبَاحُ الْخَيْرِ', 'مَعَ السَّلَامَةِ', 'وَعَلَيْكُمُ السَّلَامُ', 'شُكْرًا'], 2, 'Salam dijawab وَعَلَيْكُمُ السَّلَامُ.'),
      q('Arti dari كَمْ رَقْمُ هَاتِفِكَ؟ adalah …', ['Berapa nomor teleponmu?', 'Di mana sekolahmu?', 'Siapa temanmu?', 'Apa alamatmu?'], 0, 'كَمْ = berapa, رَقْمُ هَاتِفِكَ = nomor teleponmu.'),
      q('Kata عُنْوَانٌ berarti …', ['Nomor', 'Dekat', 'Alamat', 'Negeri'], 2, 'عُنْوَانٌ (’unwānun) berarti alamat.'),
    ],
  },

  // ------------------------------------------------------------------ BAB 2
  {
    id: 2,
    title_ar: 'اَلْمِهْنَةُ',
    title_id: 'Profesi',
    summary:
      'Mengenal nama-nama profesi, cara bertanya “siapa” dan “apakah”, serta kata tunjuk هَذَا / هَذِهِ dan ذَلِكَ / تِلْكَ.',
    objectives: [
      'Menyebutkan nama-nama profesi dalam bahasa Arab.',
      'Menanyakan dan menjawab pertanyaan tentang profesi seseorang.',
      'Menggunakan kata tunjuk untuk laki-laki dan perempuan.',
    ],
    vocab: [
      v('مِهْنَةٌ', 'mihnatun', 'profesi'),
      v('تِلْمِيذٌ', 'tilmīdzun', 'siswa (laki-laki)'),
      v('تِلْمِيذَةٌ', 'tilmīdzatun', 'siswi (perempuan)'),
      v('مُدَرِّسٌ', 'mudarrisun', 'guru (laki-laki)'),
      v('مُدَرِّسَةٌ', 'mudarrisatun', 'guru (perempuan)'),
      v('طَبِيبٌ', 'thabībun', 'dokter (laki-laki)'),
      v('طَبِيبَةٌ', 'thabībatun', 'dokter (perempuan)'),
      v('مُهَنْدِسٌ', 'muhandisun', 'insinyur / teknisi'),
      v('تَاجِرٌ', 'tājirun', 'pedagang'),
      v('فَلَّاحٌ', 'fallāhun', 'petani'),
      v('سَائِقٌ', "sā'iqun", 'sopir'),
      v('جُنْدِيٌّ', 'jundiyyun', 'tentara'),
      v('شُرْطِيٌّ', 'syurthiyyun', 'polisi'),
      v('مُوَظَّفٌ', 'muwazhzhafun', 'pegawai (laki-laki)'),
      v('مُمَرِّضَةٌ', 'mumarridhatun', 'perawat (perempuan)'),
      v('بَائِعَةٌ', "bā'i'atun", 'penjual (perempuan)'),
      v('هَذَا', 'hādzā', 'ini (laki-laki)'),
      v('هَذِهِ', 'hādzihi', 'ini (perempuan)'),
      v('ذَلِكَ', 'dzālika', 'itu (laki-laki)'),
      v('تِلْكَ', 'tilka', 'itu (perempuan)'),
      v('سَيِّدٌ', 'sayyidun', 'tuan'),
      v('سَيِّدَةٌ', 'sayyidatun', 'nyonya'),
    ],
    dialogue: {
      intro: 'Ibrahim berbincang dengan Hasan tentang profesi.',
      lines: [
        { speaker: 'إِبْرَاهِيمُ', ar: 'السَّلَامُ عَلَيْكُمْ.', id: 'Assalamu’alaikum.' },
        { speaker: 'حَسَنٌ', ar: 'وَعَلَيْكُمُ السَّلَامُ.', id: 'Wa’alaikumussalam.' },
        { speaker: 'إِبْرَاهِيمُ', ar: 'أَنَا إِبْرَاهِيمُ، أَنَا تِلْمِيذٌ. وَمَنْ أَنْتَ؟', id: 'Aku Ibrahim, aku seorang siswa. Dan siapa kamu?' },
        { speaker: 'حَسَنٌ', ar: 'أَنَا حَسَنٌ، وَأَنَا تِلْمِيذٌ أَيْضًا.', id: 'Aku Hasan, aku juga seorang siswa.' },
        { speaker: 'إِبْرَاهِيمُ', ar: 'وَمَنْ ذَلِكَ؟', id: 'Dan siapa itu?' },
        { speaker: 'حَسَنٌ', ar: 'ذَلِكَ السَّيِّدُ عُثْمَانُ، هُوَ مُدَرِّسٌ.', id: 'Itu Tuan Utsman, dia seorang guru.' },
        { speaker: 'إِبْرَاهِيمُ', ar: 'وَمَنْ تِلْكَ؟', id: 'Dan siapa itu (perempuan)?' },
        { speaker: 'حَسَنٌ', ar: 'تِلْكَ السَّيِّدَةُ عَائِشَةُ، هِيَ مُمَرِّضَةٌ.', id: 'Itu Nyonya Aisyah, dia seorang perawat.' },
      ],
    },
    notes: [
      {
        title: 'Kata tunjuk (isim isyarah)',
        body: 'Untuk yang dekat: هَذَا (laki-laki/mudzakkar) dan هَذِهِ (perempuan/muannats). Untuk yang jauh: ذَلِكَ (mudzakkar) dan تِلْكَ (muannats). Contoh: هَذَا طَبِيبٌ (ini dokter), هَذِهِ طَبِيبَةٌ (ini dokter perempuan).',
      },
      {
        title: 'Mudzakkar dan muannats',
        body: 'Banyak kata untuk perempuan dibentuk dengan menambah ـةٌ: مُدَرِّسٌ → مُدَرِّسَةٌ, طَبِيبٌ → طَبِيبَةٌ, تِلْمِيذٌ → تِلْمِيذَةٌ.',
      },
      {
        title: 'Kata tanya dan jawaban',
        body: 'مَنْ = siapa (مَنْ أَنْتَ؟ = siapa kamu?). هَلْ = apakah (pertanyaan ya/tidak). Jawabannya نَعَمْ (ya) atau لَا (tidak). Kata ganti: أَنَا (aku), هُوَ (dia laki-laki), هِيَ (dia perempuan).',
      },
    ],
    reading: {
      title: 'مِهْنَةُ أُسْرَتِي',
      ar: 'هَذَا أَبِي. هُوَ فَلَّاحٌ. وَهَذِهِ أُمِّي. هِيَ مُدَرِّسَةٌ. وَذَلِكَ أَخِي. هُوَ سَائِقٌ.',
      id: 'Ini ayahku. Dia seorang petani. Dan ini ibuku. Dia seorang guru. Dan itu saudaraku. Dia seorang sopir.',
    },
    questions: [
      q('Arti kata مِهْنَةٌ adalah …', ['Rumah', 'Profesi', 'Sekolah', 'Alamat'], 1, 'مِهْنَةٌ (mihnatun) berarti profesi.'),
      q('Arti kata طَبِيبٌ adalah …', ['Guru', 'Petani', 'Dokter', 'Sopir'], 2, 'طَبِيبٌ (thabībun) = dokter.'),
      q('Bahasa Arab “guru laki-laki” adalah …', ['مُدَرِّسٌ', 'مُدَرِّسَةٌ', 'تَاجِرٌ', 'جُنْدِيٌّ'], 0, 'مُدَرِّسٌ untuk laki-laki, مُدَرِّسَةٌ untuk perempuan.'),
      q('Bahasa Arab “perawat (perempuan)” adalah …', ['بَائِعَةٌ', 'مُمَرِّضَةٌ', 'تِلْمِيذَةٌ', 'مُوَظَّفٌ'], 1, 'مُمَرِّضَةٌ (mumarridhatun) = perawat perempuan.'),
      q('Kata tunjuk “ini” untuk perempuan adalah …', ['هَذَا', 'ذَلِكَ', 'هَذِهِ', 'تِلْكَ'], 2, 'هَذِهِ = ini (perempuan).'),
      q('Arti kata ذَلِكَ adalah …', ['Itu (laki-laki)', 'Ini (laki-laki)', 'Ini (perempuan)', 'Itu (perempuan)'], 0, 'ذَلِكَ = itu (mudzakkar), sedangkan تِلْكَ = itu (muannats).'),
      q('Arti dari وَمَنْ أَنْتَ؟ adalah …', ['Dan di mana kamu?', 'Dan apa pekerjaanmu?', 'Dan siapa kamu?', 'Dan berapa umurmu?'], 2, 'مَنْ = siapa, أَنْتَ = kamu.'),
      q('Bahasa Arab dari “petani” adalah …', ['سَائِقٌ', 'فَلَّاحٌ', 'تَاجِرٌ', 'شُرْطِيٌّ'], 1, 'فَلَّاحٌ (fallāhun) = petani.'),
      q('Lengkapilah: “… سَائِقٌ” (Itu sopir – laki-laki).', ['ذَلِكَ', 'تِلْكَ', 'هَذِهِ', 'مَنْ'], 0, 'سَائِقٌ bentuk laki-laki, maka kata tunjuknya ذَلِكَ (atau هَذَا).'),
      q('Kata tanya yang berarti “siapa” adalah …', ['أَيْنَ', 'كَمْ', 'هَلْ', 'مَنْ'], 3, 'مَنْ = siapa; أَيْنَ = di mana; كَمْ = berapa; هَلْ = apakah.'),
    ],
  },

  // ------------------------------------------------------------------ BAB 3
  {
    id: 3,
    title_ar: 'أَمَلِي',
    title_id: 'Cita-citaku',
    summary:
      'Berbicara tentang cita-cita dan harapan di masa depan memakai pola أُرِيدُ أَنْ أَكُونَ … (aku ingin menjadi …).',
    objectives: [
      'Mengungkapkan cita-cita dalam bahasa Arab.',
      'Menanyakan cita-cita teman.',
      'Memahami kosakata terkait pekerjaan dan masa depan.',
    ],
    vocab: [
      v('أَمَلٌ', 'amalun', 'harapan / cita-cita'),
      v('الْمُسْتَقْبَلُ', 'al-mustaqbalu', 'masa depan / akan datang'),
      v('أُرِيدُ', 'urīdu', 'aku ingin'),
      v('أَنْ أَكُونَ', 'an akūna', 'agar aku menjadi'),
      v('عَمَلٌ', "'amalun", 'pekerjaan'),
      v('مُفِيدٌ', 'mufīdun', 'bermanfaat'),
      v('مَاهِرٌ', 'māhirun', 'cerdas / terampil'),
      v('مُعَلِّمٌ', "mu'allimun", 'pengajar (laki-laki)'),
      v('طَبِيبٌ', 'thabībun', 'dokter'),
      v('شُرْطِيٌّ', 'syurthiyyun', 'polisi'),
      v('الْمَرِيضُ', 'al-marīdhu', 'pasien'),
      v('الْمُسْتَشْفَى', 'al-mustasyfā', 'rumah sakit'),
      v('الْأَمْرَاضُ', 'al-amrādhu', 'penyakit'),
      v('الْأَمْنُ', 'al-amnu', 'keamanan'),
      v('حَافِظٌ', 'hāfizhun', 'penjaga'),
      v('الشَّرِكَةُ', 'asy-syarikatu', 'perusahaan'),
      v('يُسَاعِدُ', "yusā'idu", 'membantu'),
      v('يُدَرِّسُ', 'yudarrisu', 'mengajar'),
      v('يُعَالِجُ', "yu'āliju", 'mengobati'),
    ],
    dialogue: {
      intro: 'Yusuf berbicara dengan Umar tentang cita-citanya menjadi dokter di masa depan.',
      lines: [
        { speaker: 'يُوسُفُ', ar: 'صَبَاحُ الْخَيْرِ يَا عُمَرُ.', id: 'Selamat pagi, wahai Umar.' },
        { speaker: 'عُمَرُ', ar: 'صَبَاحُ النُّورِ يَا يُوسُفُ. مَاذَا تُرِيدُ فِي الْمُسْتَقْبَلِ؟', id: 'Selamat pagi. Apa yang kamu inginkan di masa depan?' },
        { speaker: 'يُوسُفُ', ar: 'أُرِيدُ أَنْ أَكُونَ طَبِيبًا.', id: 'Aku ingin menjadi dokter.' },
        { speaker: 'عُمَرُ', ar: 'مَا شَاءَ اللَّهُ، عَمَلُ الطَّبِيبِ مُفِيدٌ.', id: 'Masya Allah, pekerjaan dokter itu bermanfaat.' },
        { speaker: 'يُوسُفُ', ar: 'نَعَمْ، هُوَ يُسَاعِدُ الْمَرِيضَ كُلَّ يَوْمٍ. وَأَنْتَ؟', id: 'Ya, dia membantu pasien setiap hari. Dan kamu?' },
        { speaker: 'عُمَرُ', ar: 'أَنَا أُرِيدُ أَنْ أَكُونَ شُرْطِيًّا، إِنْ شَاءَ اللَّهُ.', id: 'Aku ingin menjadi polisi, insya Allah.' },
      ],
    },
    notes: [
      {
        title: 'Pola cita-cita',
        body: 'أُرِيدُ أَنْ أَكُونَ + profesi. Setelah أَكُونَ, profesi dibaca berakhiran tanwin fathah: طَبِيبًا (dokter), شُرْطِيًّا (polisi), مُدَرِّسًا (guru), مُهَنْدِسًا (insinyur).',
      },
      {
        title: 'Menanyakan cita-cita',
        body: 'مَاذَا تُرِيدُ فِي الْمُسْتَقْبَلِ؟ = Apa yang kamu inginkan di masa depan? Jawab: أُرِيدُ أَنْ أَكُونَ …',
      },
      {
        title: 'Ungkapan penting',
        body: 'مَا شَاءَ اللَّهُ (Masya Allah) diucapkan untuk mengagumi sesuatu. إِنْ شَاءَ اللَّهُ (Insya Allah) diucapkan untuk harapan di masa depan.',
      },
    ],
    reading: {
      title: 'أَمَلِي',
      ar: 'اسْمِي أَحْمَدُ. أَنَا تِلْمِيذٌ مَاهِرٌ. فِي الْمُسْتَقْبَلِ أُرِيدُ أَنْ أَكُونَ شُرْطِيًّا. الشُّرْطِيُّ يَحْفَظُ الْأَمْنَ. عَمَلُهُ مُفِيدٌ لِلْوَطَنِ.',
      id: 'Namaku Ahmad. Aku siswa yang cerdas. Di masa depan aku ingin menjadi polisi. Polisi menjaga keamanan. Pekerjaannya bermanfaat bagi tanah air.',
    },
    questions: [
      q('Arti kata أَمَلٌ adalah …', ['Pekerjaan', 'Cita-cita / harapan', 'Penyakit', 'Perusahaan'], 1, 'أَمَلٌ (amalun) = harapan atau cita-cita.'),
      q('Arti kata الْمُسْتَقْبَلُ adalah …', ['Masa lalu', 'Masa kini', 'Masa depan', 'Masa kecil'], 2, 'الْمُسْتَقْبَلُ = masa depan / akan datang.'),
      q('Arti dari أُرِيدُ أَنْ أَكُونَ طَبِيبًا adalah …', ['Aku ingin menjadi dokter', 'Aku ingin bertemu dokter', 'Aku sedang sakit', 'Aku bekerja di rumah sakit'], 0, 'أُرِيدُ = aku ingin, أَنْ أَكُونَ = menjadi, طَبِيبًا = dokter.'),
      q('Bahasa Arab dari “Aku ingin menjadi polisi” adalah …', ['أُرِيدُ أَنْ أَكُونَ طَبِيبًا', 'أُرِيدُ أَنْ أَكُونَ شُرْطِيًّا', 'أُرِيدُ أَنْ أَكُونَ مُدَرِّسًا', 'أَنَا تِلْمِيذٌ'], 1, 'شُرْطِيًّا = polisi.'),
      q('Arti dari مَاذَا تُرِيدُ فِي الْمُسْتَقْبَلِ؟ adalah …', ['Di mana kamu tinggal?', 'Siapa namamu?', 'Berapa umurmu?', 'Apa yang kamu inginkan di masa depan?'], 3, 'مَاذَا = apa, تُرِيدُ = kamu ingin, فِي الْمُسْتَقْبَلِ = di masa depan.'),
      q('Pada dialog, Yusuf bercita-cita menjadi …', ['Dokter', 'Polisi', 'Guru', 'Sopir'], 0, 'Yusuf berkata: أُرِيدُ أَنْ أَكُونَ طَبِيبًا.'),
      q('Arti kata مُفِيدٌ adalah …', ['Berbahaya', 'Bermanfaat', 'Jauh', 'Besar'], 1, 'مُفِيدٌ (mufīdun) = bermanfaat.'),
      q('Ucapan untuk mengagumi sesuatu adalah …', ['إِنْ شَاءَ اللَّهُ', 'الْحَمْدُ لِلَّهِ', 'مَا شَاءَ اللَّهُ', 'بِسْمِ اللَّهِ'], 2, 'مَا شَاءَ اللَّهُ diucapkan saat kagum.'),
      q('Ucapan yang berarti “jika Allah menghendaki” adalah …', ['إِنْ شَاءَ اللَّهُ', 'مَا شَاءَ اللَّهُ', 'السَّلَامُ عَلَيْكُمْ', 'صَبَاحُ الْخَيْرِ'], 0, 'إِنْ شَاءَ اللَّهُ = insya Allah.'),
      q('Arti kata الْمُسْتَشْفَى adalah …', ['Sekolah', 'Perusahaan', 'Pasar', 'Rumah sakit'], 3, 'الْمُسْتَشْفَى = rumah sakit, tempat dokter bekerja.'),
    ],
  },

  // ------------------------------------------------------------------ BAB 4
  {
    id: 4,
    title_ar: 'أَفْرَادُ الْأُسْرَةِ',
    title_id: 'Anggota Keluarga',
    summary:
      'Memperkenalkan anggota keluarga: ayah, ibu, saudara, kakek, nenek, paman, dan bibi, serta cara menyebut “-ku” dan “-nya”.',
    objectives: [
      'Menyebutkan anggota keluarga dalam bahasa Arab.',
      'Memperkenalkan anggota keluarga kepada teman.',
      'Menggunakan kata milik “-ku” dan “-nya”.',
    ],
    vocab: [
      v('أُسْرَةٌ', 'usratun', 'keluarga'),
      v('أَبٌ', 'abun', 'ayah'),
      v('أُمٌّ', 'ummun', 'ibu'),
      v('أَخٌ', 'akhun', 'saudara laki-laki'),
      v('أُخْتٌ', 'ukhtun', 'saudara perempuan'),
      v('جَدٌّ', 'jaddun', 'kakek'),
      v('جَدَّةٌ', 'jaddatun', 'nenek'),
      v('عَمٌّ', "'ammun", 'paman'),
      v('عَمَّةٌ', "'ammatun", 'bibi'),
      v('ابْنٌ', 'ibnun', 'anak laki-laki'),
      v('ابْنَةٌ', 'ibnatun', 'anak perempuan'),
      v('صُورَةٌ', 'shūratun', 'foto / gambar'),
      v('سَعِيدَةٌ', "sa'īdatun", 'bahagia (perempuan)'),
      v('صَغِيرَةٌ', 'shaghīratun', 'kecil / adik (perempuan)'),
      v('طَالِبٌ', 'thālibun', 'pelajar (laki-laki)'),
    ],
    dialogue: {
      intro: 'Umar memperkenalkan anggota keluarganya kepada Usman.',
      lines: [
        { speaker: 'عُمَرُ', ar: 'هَذِهِ صُورَةُ أُسْرَتِي.', id: 'Ini foto keluargaku.' },
        { speaker: 'عُثْمَانُ', ar: 'مَنْ هَذَا؟', id: 'Siapa ini?' },
        { speaker: 'عُمَرُ', ar: 'هَذَا أَبِي، هُوَ فَلَّاحٌ.', id: 'Ini ayahku, dia seorang petani.' },
        { speaker: 'عُثْمَانُ', ar: 'وَمَنْ هَذِهِ؟', id: 'Dan siapa ini (perempuan)?' },
        { speaker: 'عُمَرُ', ar: 'هَذِهِ أُمِّي، هِيَ مُدَرِّسَةٌ.', id: 'Ini ibuku, dia seorang guru.' },
        { speaker: 'عُثْمَانُ', ar: 'وَمَنْ هَذِهِ الصَّغِيرَةُ؟', id: 'Dan siapa anak kecil ini?' },
        { speaker: 'عُمَرُ', ar: 'هَذِهِ أُخْتِي الصَّغِيرَةُ، اسْمُهَا فَاطِمَةُ.', id: 'Ini adik perempuanku, namanya Fatimah.' },
      ],
    },
    notes: [
      {
        title: 'Kata milik “-ku”',
        body: 'Tambahkan ـِي di akhir kata: أَبِي (ayahku), أُمِّي (ibuku), أَخِي (saudara laki-lakiku), أُخْتِي (saudara perempuanku), جَدِّي (kakekku), جَدَّتِي (nenekku).',
      },
      {
        title: 'Kata milik “-nya”',
        body: 'Untuk laki-laki ـهُ: اسْمُهُ (namanya – laki-laki). Untuk perempuan ـهَا: اسْمُهَا (namanya – perempuan).',
      },
      {
        title: 'Memperkenalkan keluarga',
        body: 'Gunakan pola: هَذَا + anggota keluarga laki-laki (هَذَا أَبِي) dan هَذِهِ + anggota keluarga perempuan (هَذِهِ أُمِّي).',
      },
    ],
    reading: {
      title: 'أُسْرَتِي',
      ar: 'هَذِهِ أُسْرَتِي. هَذَا أَبِي وَهَذِهِ أُمِّي. هَذَا جَدِّي وَهَذِهِ جَدَّتِي. أَنَا وَأَخِي وَأُخْتِي سُعَدَاءُ فِي بَيْتِنَا.',
      id: 'Ini keluargaku. Ini ayahku dan ini ibuku. Ini kakekku dan ini nenekku. Aku, saudaraku, dan saudariku bahagia di rumah kami.',
    },
    questions: [
      q('Arti kata أُسْرَةٌ adalah …', ['Keluarga', 'Sekolah', 'Rumah', 'Teman'], 0, 'أُسْرَةٌ (usratun) = keluarga.'),
      q('Bahasa Arab dari “ayah” adalah …', ['أُمٌّ', 'أَبٌ', 'أَخٌ', 'جَدٌّ'], 1, 'أَبٌ = ayah, أُمٌّ = ibu.'),
      q('Bahasa Arab dari “ibu” adalah …', ['أُخْتٌ', 'جَدَّةٌ', 'عَمَّةٌ', 'أُمٌّ'], 3, 'أُمٌّ (ummun) = ibu.'),
      q('Arti kata أُخْتٌ adalah …', ['Saudara laki-laki', 'Bibi', 'Saudara perempuan', 'Nenek'], 2, 'أُخْتٌ = saudara perempuan.'),
      q('Bahasa Arab dari “kakek” adalah …', ['جَدٌّ', 'جَدَّةٌ', 'عَمٌّ', 'ابْنٌ'], 0, 'جَدٌّ = kakek, جَدَّةٌ = nenek.'),
      q('Bahasa Arab dari “nenek” adalah …', ['عَمَّةٌ', 'جَدَّةٌ', 'أُخْتٌ', 'ابْنَةٌ'], 1, 'جَدَّةٌ (jaddatun) = nenek.'),
      q('Arti kata أَخِي adalah …', ['Ayahku', 'Ibuku', 'Saudara laki-lakiku', 'Pamanku'], 2, 'أَخٌ = saudara laki-laki; ـِي = milikku, jadi أَخِي = saudara laki-lakiku.'),
      q('Arti dari أُمِّي مُدَرِّسَةٌ adalah …', ['Ibuku seorang dokter', 'Ibuku seorang guru', 'Ayahku seorang guru', 'Nenekku seorang guru'], 1, 'أُمِّي = ibuku, مُدَرِّسَةٌ = guru perempuan.'),
      q('Arti dari هَذَا أَبِي adalah …', ['Itu ibuku', 'Ini kakekku', 'Ini saudaraku', 'Ini ayahku'], 3, 'هَذَا = ini (laki-laki), أَبِي = ayahku.'),
      q('Kata “namanya” untuk perempuan adalah …', ['اسْمُهُ', 'اسْمُهَا', 'اسْمِي', 'اسْمُكَ'], 1, 'اسْمُهَا = namanya (perempuan); اسْمُهُ = namanya (laki-laki).'),
    ],
  },

  // ------------------------------------------------------------------ BAB 5
  {
    id: 5,
    title_ar: 'فِي الْبَيْتِ',
    title_id: 'Di Rumah',
    summary:
      'Mengenal ruangan di rumah dan kegiatan sehari-hari anggota keluarga seperti memasak, mencuci, dan menyiram bunga.',
    objectives: [
      'Menyebutkan nama ruangan di dalam rumah.',
      'Menyebutkan kegiatan di rumah dalam bahasa Arab.',
      'Membaca dan memahami teks pendek tentang kegiatan di rumah.',
    ],
    vocab: [
      v('غُرْفَةُ النَّوْمِ', "ghurfatun-nawmi", 'kamar tidur'),
      v('غُرْفَةُ الضُّيُوفِ', 'ghurfatudh-dhuyūfi', 'ruang tamu'),
      v('يَوْمٌ', 'yawmun', 'hari'),
      v('عُطْلَةٌ', "'uthlatun", 'libur'),
      v('أَزْهَارٌ', 'azhārun', 'bunga-bunga'),
      v('يَسْقِي', 'yasqī', 'menyiram'),
      v('يَطْبُخُ', 'yathbukhu', 'memasak'),
      v('الْأَرُزُّ', 'al-aruzzu', 'beras / nasi'),
      v('يَغْسِلُ', 'yaghsilu', 'mencuci'),
      v('الْمَلَابِسُ', 'al-malābisu', 'pakaian'),
      v('يَكْنُسُ', 'yaknusu', 'menyapu'),
      v('يَكْوِي', 'yakwī', 'menyetrika'),
      v('أَطْبَاقٌ', 'athbāqun', 'piring-piring'),
      v('يَقْرَأُ', "yaqra'u", 'membaca'),
      v('يَنَامُ', 'yanāmu', 'tidur'),
    ],
    dialogue: {
      intro: 'Kegiatan keluarga Ahmad di rumah pada hari libur.',
      lines: [
        { speaker: 'أَحْمَدُ', ar: 'يَوْمُ الْأَحَدِ عُطْلَةٌ. أَنَا فِي الْبَيْتِ مَعَ أُسْرَتِي.', id: 'Hari Ahad libur. Aku di rumah bersama keluargaku.' },
        { speaker: 'أَحْمَدُ', ar: 'أَبِي يَسْقِي الْأَزْهَارَ.', id: 'Ayahku menyiram bunga-bunga.' },
        { speaker: 'أَحْمَدُ', ar: 'أُمِّي تَطْبُخُ الْأَرُزَّ.', id: 'Ibuku memasak nasi.' },
        { speaker: 'أَحْمَدُ', ar: 'أُخْتِي تَغْسِلُ الْمَلَابِسَ.', id: 'Saudariku mencuci pakaian.' },
        { speaker: 'أَحْمَدُ', ar: 'أَخِي يَقْرَأُ فِي غُرْفَةِ الضُّيُوفِ.', id: 'Saudaraku membaca di ruang tamu.' },
        { speaker: 'أَحْمَدُ', ar: 'وَأَنَا أَنَامُ فِي غُرْفَةِ النَّوْمِ.', id: 'Dan aku tidur di kamar tidur.' },
      ],
    },
    notes: [
      {
        title: 'Kata kerja sekarang (fi’il mudhari’)',
        body: 'Untuk “dia laki-laki” awali dengan ي: يَطْبُخُ (dia memasak), يَقْرَأُ (dia membaca). Untuk “dia perempuan” awali dengan ت: تَطْبُخُ, تَغْسِلُ. Untuk “aku” awali dengan أ: أَنَامُ (aku tidur).',
      },
      {
        title: 'Tempat dengan فِي',
        body: 'فِي berarti “di”. Kata setelah فِي dibaca berharakat kasrah: فِي غُرْفَةِ النَّوْمِ (di kamar tidur), فِي الْبَيْتِ (di rumah).',
      },
    ],
    reading: {
      title: 'يَوْمُ الْعُطْلَةِ',
      ar: 'يَوْمُ الْأَحَدِ عُطْلَةٌ. أَبِي يَسْقِي الْأَزْهَارَ. أُمِّي تَطْبُخُ الْأَرُزَّ. أُخْتِي تَغْسِلُ الْمَلَابِسَ. أَنَا سَعِيدٌ فِي الْبَيْتِ.',
      id: 'Hari Ahad adalah hari libur. Ayahku menyiram bunga. Ibuku memasak nasi. Saudariku mencuci pakaian. Aku bahagia di rumah.',
    },
    questions: [
      q('Arti dari غُرْفَةُ النَّوْمِ adalah …', ['Ruang tamu', 'Kamar tidur', 'Dapur', 'Kamar mandi'], 1, 'غُرْفَةُ النَّوْمِ = kamar tidur.'),
      q('Arti dari غُرْفَةُ الضُّيُوفِ adalah …', ['Kamar tidur', 'Ruang makan', 'Ruang tamu', 'Teras'], 2, 'غُرْفَةُ الضُّيُوفِ = ruang tamu (ruang untuk para tamu).'),
      q('Arti kata يَطْبُخُ adalah …', ['Memasak', 'Mencuci', 'Menyapu', 'Membaca'], 0, 'يَطْبُخُ (yathbukhu) = memasak.'),
      q('Arti dari يَغْسِلُ الْمَلَابِسَ adalah …', ['Membeli pakaian', 'Menyetrika pakaian', 'Menjahit pakaian', 'Mencuci pakaian'], 3, 'يَغْسِلُ = mencuci, الْمَلَابِسَ = pakaian.'),
      q('Arti kata أَزْهَارٌ adalah …', ['Pohon', 'Bunga', 'Buah', 'Daun'], 1, 'أَزْهَارٌ = bunga-bunga.'),
      q('Bahasa Arab dari “menyiram bunga” adalah …', ['يَطْبُخُ الْأَرُزَّ', 'يَقْرَأُ الْكِتَابَ', 'يَسْقِي الْأَزْهَارَ', 'يَغْسِلُ الْأَطْبَاقَ'], 2, 'يَسْقِي = menyiram, الْأَزْهَارَ = bunga-bunga.'),
      q('Arti kata عُطْلَةٌ adalah …', ['Libur', 'Sekolah', 'Hari', 'Pagi'], 0, 'عُطْلَةٌ (’uthlatun) = libur.'),
      q('Bahasa Arab dari “Ibuku memasak nasi” adalah …', ['أَبِي يَسْقِي الْأَزْهَارَ', 'أُمِّي تَطْبُخُ الْأَرُزَّ', 'أُخْتِي تَغْسِلُ الْمَلَابِسَ', 'أَخِي يَنَامُ'], 1, 'أُمِّي = ibuku, تَطْبُخُ = memasak (perempuan), الْأَرُزَّ = nasi.'),
      q('Arti kata يَنَامُ adalah …', ['Membaca', 'Berlari', 'Makan', 'Tidur'], 3, 'يَنَامُ (yanāmu) = tidur.'),
      q('Arti kata أَطْبَاقٌ adalah …', ['Piring-piring', 'Pakaian', 'Bunga-bunga', 'Beras'], 0, 'أَطْبَاقٌ = piring-piring.'),
    ],
  },

  // ------------------------------------------------------------------ BAB 6
  {
    id: 6,
    title_ar: 'أُحِبُّ إِنْدُونِيسِيَا',
    title_id: 'Aku Cinta Indonesia',
    summary:
      'Mengenal keindahan alam dan tempat bersejarah di Indonesia, seperti Candi Borobudur, Pantai Kuta, Gunung Bromo, dan Monas.',
    objectives: [
      'Mengungkapkan rasa cinta kepada tanah air dalam bahasa Arab.',
      'Menyebutkan tempat-tempat indah di Indonesia dalam bahasa Arab.',
      'Membaca teks pendek tentang pemandangan alam Indonesia.',
    ],
    vocab: [
      v('بَلَدٌ', 'baladun', 'negeri / negara'),
      v('أُحِبُّ', 'uhibbu', 'aku cinta / aku suka'),
      v('الْمَنَاظِرُ', 'al-manāzhiru', 'pemandangan'),
      v('جَمِيلَةٌ', 'jamīlatun', 'indah (perempuan)'),
      v('كَثِيرَةٌ', 'katsīratun', 'banyak'),
      v('شَاطِئُ الْبَحْرِ', "syāthi'ul-bahri", 'pantai'),
      v('الْوُسْطَى', 'al-wusthā', 'tengah'),
      v('هَيْكَلٌ', 'haykalun', 'candi'),
      v('حَاصِلَاتٌ', 'hāshilātun', 'hasil bumi / produk'),
      v('لَطِيفٌ', 'lathīfun', 'sejuk / lembut'),
      v('هَوَاءٌ', 'hawā’un', 'udara'),
      v('هُنَاكَ', 'hunāka', 'di sana (ada)'),
    ],
    dialogue: {
      intro: 'Percakapan singkat tentang tempat indah di Indonesia.',
      lines: [
        { speaker: 'سَلْمَى', ar: 'أُحِبُّ إِنْدُونِيسِيَا. هِيَ بَلَدِي.', id: 'Aku cinta Indonesia. Dia negeriku.' },
        { speaker: 'أَحْمَدُ', ar: 'لِمَاذَا؟', id: 'Mengapa?' },
        { speaker: 'سَلْمَى', ar: 'لِأَنَّ فِيهَا مَنَاظِرَ جَمِيلَةً كَثِيرَةً.', id: 'Karena di dalamnya banyak pemandangan yang indah.' },
        { speaker: 'أَحْمَدُ', ar: 'أَيْنَ هَيْكَلُ بُورُوبُودُورَ؟', id: 'Di mana Candi Borobudur?' },
        { speaker: 'سَلْمَى', ar: 'هُوَ فِي جَاوَا الْوُسْطَى.', id: 'Dia di Jawa Tengah.' },
        { speaker: 'أَحْمَدُ', ar: 'وَأَيْنَ شَاطِئُ كُوتَا؟', id: 'Dan di mana Pantai Kuta?' },
        { speaker: 'سَلْمَى', ar: 'هُوَ فِي بَالِي.', id: 'Dia di Bali.' },
      ],
    },
    notes: [
      {
        title: 'Tempat terkenal di Indonesia',
        body: 'هَيْكَلُ بُورُوبُودُورَ (Candi Borobudur) di جَاوَا الْوُسْطَى (Jawa Tengah) • شَاطِئُ كُوتَا (Pantai Kuta) di بَالِي (Bali) • جَبَلُ بُرُومُو (Gunung Bromo) • النُّصُبُ التَّذْكَارِيُّ الْوَطَنِيُّ / Monas di جَاكَرْتَا (Jakarta).',
      },
      {
        title: 'Menyatakan cinta tanah air',
        body: 'أُحِبُّ إِنْدُونِيسِيَا = Aku cinta Indonesia. Mencintai tanah air adalah bagian dari akhlak yang baik. Kata هُنَاكَ berarti “di sana (ada)”, contoh: هُنَاكَ شَاطِئٌ جَمِيلٌ (di sana ada pantai yang indah).',
      },
      {
        title: 'Sifat mengikuti benda',
        body: 'Kata sifat menyesuaikan benda yang disifati. Benda jamak/tak berakal biasanya memakai sifat muannats: مَنَاظِرُ جَمِيلَةٌ (pemandangan yang indah).',
      },
    ],
    reading: {
      title: 'أُحِبُّ إِنْدُونِيسِيَا',
      ar: 'إِنْدُونِيسِيَا بَلَدِي. أُحِبُّ إِنْدُونِيسِيَا. فِي إِنْدُونِيسِيَا مَنَاظِرُ جَمِيلَةٌ كَثِيرَةٌ. هُنَاكَ هَيْكَلُ بُورُوبُودُورَ فِي جَاوَا الْوُسْطَى، وَشَاطِئُ كُوتَا فِي بَالِي. وَالْهَوَاءُ فِي الْجِبَالِ لَطِيفٌ.',
      id: 'Indonesia adalah negeriku. Aku cinta Indonesia. Di Indonesia banyak pemandangan yang indah. Di sana ada Candi Borobudur di Jawa Tengah, dan Pantai Kuta di Bali. Udara di pegunungan sejuk.',
    },
    questions: [
      q('Arti kata بَلَدٌ adalah …', ['Negeri / negara', 'Rumah', 'Jalan', 'Sekolah'], 0, 'بَلَدٌ (baladun) = negeri atau negara.'),
      q('Arti kata أُحِبُّ adalah …', ['Aku benci', 'Aku cinta / suka', 'Aku lihat', 'Aku ingin'], 1, 'أُحِبُّ = aku cinta / aku suka.'),
      q('Arti kata جَمِيلَةٌ adalah …', ['Banyak', 'Jauh', 'Indah', 'Sejuk'], 2, 'جَمِيلَةٌ (jamīlatun) = indah.'),
      q('Arti dari شَاطِئُ الْبَحْرِ adalah …', ['Gunung', 'Pulau', 'Sungai', 'Pantai'], 3, 'شَاطِئُ الْبَحْرِ = pantai (tepi laut).'),
      q('Menurut teks, Candi Borobudur berada di …', ['جَاوَا الْوُسْطَى', 'بَالِي', 'جَاكَرْتَا', 'سُومَطْرَةُ'], 0, 'هَيْكَلُ بُورُوبُودُورَ فِي جَاوَا الْوُسْطَى = Candi Borobudur di Jawa Tengah.'),
      q('Menurut teks, Pantai Kuta berada di …', ['جَاوَا الْوُسْطَى', 'بَالِي', 'جَاكَرْتَا', 'كَالِيمَانْتَان'], 1, 'شَاطِئُ كُوتَا فِي بَالِي = Pantai Kuta di Bali.'),
      q('Arti dari أُحِبُّ إِنْدُونِيسِيَا adalah …', ['Aku tinggal di Indonesia', 'Aku belajar di Indonesia', 'Aku cinta Indonesia', 'Aku ingin ke Indonesia'], 2, 'أُحِبُّ = aku cinta, إِنْدُونِيسِيَا = Indonesia.'),
      q('Arti kata هُنَاكَ adalah …', ['Di sini', 'Kemarin', 'Besok', 'Di sana (ada)'], 3, 'هُنَاكَ = di sana (ada).'),
      q('Arti kata هَيْكَلٌ adalah …', ['Candi', 'Pantai', 'Gunung', 'Pasar'], 0, 'هَيْكَلٌ = candi.'),
      q('Monas (Monumen Nasional) berada di kota …', ['بَانْدُونْجُ', 'جَاكَرْتَا', 'سُورَابَايَا', 'مَدِينَةُ مَاكَاسَارَ'], 1, 'Monas berada di Jakarta (جَاكَرْتَا), ibu kota Indonesia.'),
    ],
  },
];

// Versi untuk dikirim ke siswa: tanpa kunci jawaban dan penjelasan
function publicLesson(l) {
  return {
    id: l.id,
    title_ar: l.title_ar,
    title_id: l.title_id,
    summary: l.summary,
    objectives: l.objectives,
    vocab: l.vocab,
    dialogue: l.dialogue,
    notes: l.notes,
    reading: l.reading,
    questions: l.questions.map((x) => ({ question: x.question, options: x.options })),
  };
}

module.exports = { lessons, publicLesson };
