export interface ObjectionCard {
  id: string;
  title: string;
  argument: string;
  points: number;
  strength: "strong" | "weak";
  judgeReply: string;
  followUp: string;
  tag: string;
}

export interface ObjectionTopic {
  id: string;
  category: string;
  title: string;
  openingStatement: string;
  cards: ObjectionCard[];
}

export interface JudgeVerdict {
  isValid: boolean;
  pointsDelta: number;
  target: "opponent" | "self";
  comment: string;
  nextDiscussion: string;
  replacementCard: ObjectionCard;
}

export const OBJECTION_TOPICS: ObjectionTopic[] = [
  {
    id: "sekolah-plastik",
    category: "Lingkungan",
    title: "Apakah kantong plastik harus dilarang di kantin sekolah?",
    openingStatement:
      "Hakim membuka sidang: Plastik sekali pakai bikin sekolah penuh sampah! Bagaimana sanggahan kalian?",
    cards: [
      {
        id: "pl-1",
        title: "Bawa Tempat Makan",
        argument: "Membawa tumbler dan kotak makan sendiri jauh lebih hemat dan bersih!",
        points: 25,
        strength: "strong",
        judgeReply: "Sanggahan cerdas! Kebiasaan itu benar-benar mengurangi sampah plastik.",
        followUp: "Baik! Tapi bagaimana kalau ada siswa yang lupa membawa tempat makan?",
        tag: "Solusi",
      },
      {
        id: "pl-2",
        title: "Daur Ulang Kreatif",
        argument: "Plastik bersih bisa diolah jadi kerajinan tangan dan pot tanaman sekolah.",
        points: 20,
        strength: "strong",
        judgeReply: "Menarik! Itu bisa jadi proyek edukasi daur ulang yang keren.",
        followUp: "Kalau begitu, apakah sekolah perlu menyediakan bank sampah khusus?",
        tag: "Fakta",
      },
      {
        id: "pl-3",
        title: "Bungkus Daun",
        argument: "Kantin bisa memakai daun pisang atau kertas ramah lingkungan yang mudah terurai.",
        points: 30,
        strength: "strong",
        judgeReply: "Luar biasa! Tradisi ramah lingkungan ini sangat tepat untuk sekolah.",
        followUp: "Lanjut! Apakah harga makanan tetap terjangkau jika memakai daun?",
        tag: "Kuat",
      },
      {
        id: "pl-4",
        title: "Buang di Sungai",
        argument: "Kalau sampah plastik banyak, tinggal dibuang saja ke selokan supaya hilang.",
        points: 25,
        strength: "weak",
        judgeReply: "Ditolak! Membuang sampah ke selokan justru menyebabkan banjir dan polusi.",
        followUp: "Ayo cari alasan yang lebih bertanggung jawab untuk menjaga lingkungan!",
        tag: "Risiko",
      },
      {
        id: "pl-5",
        title: "Malas Cuci Piring",
        argument: "Pakai plastik terus saja karena mencuci piring itu bikin capek.",
        points: 20,
        strength: "weak",
        judgeReply: "Kurang tepat! Menjaga bumi jauh lebih penting daripada rasa malas.",
        followUp: "Coba ajukan argumen yang lebih masuk akal tentang sampah kantin.",
        tag: "Opini",
      },
      {
        id: "pl-6",
        title: "Bank Sampah",
        argument: "Siswa bisa menukar botol plastik bersih dengan poin bintang di perpustakaan.",
        points: 25,
        strength: "strong",
        judgeReply: "Setuju! Sistem hadiah membuat anak-anak semangat memilah sampah.",
        followUp: "Lawan, bagaimana tanggapanmu soal ide hadiah poin bintang ini?",
        tag: "Ide",
      },
      {
        id: "pl-7",
        title: "Bakar di Lapangan",
        argument: "Sisa plastik dibakar saja setiap sore di dekat kelas biar bersih.",
        points: 30,
        strength: "weak",
        judgeReply: "Keberatan ditolak keras! Asap plastik sangat berbahaya bagi pernapasan.",
        followUp: "Hakim mengingatkan: utamakan kesehatan dan udara bersih di sekolah!",
        tag: "Bahaya",
      },
      {
        id: "pl-8",
        title: "Peminjaman Gelas",
        argument: "Kantin menyediakan gelas pakai ulang yang dikembalikan setelah minum.",
        points: 20,
        strength: "strong",
        judgeReply: "Praktis sekali! Gelas pakai ulang memang terbukti mengurangi limbah.",
        followUp: "Sekarang kita bahas: bagaimana memastikan semua gelas kembali bersih?",
        tag: "Bukti",
      },
    ],
  },
  {
    id: "gadget-belajar",
    category: "Teknologi",
    title: "Bolehkah siswa SD memakai tablet saat jam belajar di kelas?",
    openingStatement:
      "Sidang dimulai! Apakah tablet membantu belajar atau justru bikin siswa tidak fokus?",
    cards: [
      {
        id: "gd-1",
        title: "Atur Timer Belajar",
        argument: "Tablet dipakai hanya 20 menit untuk kuis interaktif lalu ditutup lagi.",
        points: 25,
        strength: "strong",
        judgeReply: "Argumen seimbang! Aturan waktu membuat teknologi jadi alat belajar hebat.",
        followUp: "Nah, siapa yang sebaiknya bertugas mengawasi pemakaian timer itu?",
        tag: "Aturan",
      },
      {
        id: "gd-2",
        title: "Main Game Terus",
        argument: "Boleh dong, biar bisa diam-diam main game saat guru menjelaskan!",
        points: 25,
        strength: "weak",
        judgeReply: "Ditolak! Bermain game saat pelajaran jelas membuat siswa tertinggal materi.",
        followUp: "Fokus ya! Jelaskan manfaat atau aturan yang baik untuk tablet di kelas.",
        tag: "Opini",
      },
      {
        id: "gd-3",
        title: "Hemat Kertas Buku",
        argument: "E-book di tablet mengurangi pemakaian kertas sehingga ikut menjaga pohon.",
        points: 30,
        strength: "strong",
        judgeReply: "Poin mantap! Belajar digital juga bisa berdampak baik untuk hutan kita.",
        followUp: "Tapi apakah mata anak tetap aman jika membaca terlalu lama di layar?",
        tag: "Fakta",
      },
      {
        id: "gd-4",
        title: "Animasi Sains",
        argument: "Video eksperimen 3D di tablet bikin pelajaran IPA lebih mudah dipahami.",
        points: 20,
        strength: "strong",
        judgeReply: "Benar sekali! Visual yang menarik membantu siswa cepat mengerti konsep.",
        followUp: "Lawan, masihkah kamu punya alasan kenapa tablet perlu dibatasi?",
        tag: "Bukti",
      },
      {
        id: "gd-5",
        title: "Tidur di Kelas",
        argument: "Kalau ada tablet, siswa tidak perlu mendengarkan guru lagi sama sekali.",
        points: 20,
        strength: "weak",
        judgeReply: "Sanggahan lemah! Peran guru tetap nomor satu untuk membimbing siswa.",
        followUp: "Ayo berikan alasan yang lebih mendukung kerja sama guru dan teknologi.",
        tag: "Lemah",
      },
      {
        id: "gd-6",
        title: "Mode Fokus Sekolah",
        argument: "Tablet sekolah bisa dikunci agar hanya membuka aplikasi pelajaran.",
        points: 25,
        strength: "strong",
        judgeReply: "Sangat logis! Fitur mode fokus mencegah siswa terdistraksi di kelas.",
        followUp: "Pembahasan lanjut: bagaimana jika koneksi internet di sekolah lambat?",
        tag: "Solusi",
      },
      {
        id: "gd-7",
        title: "Bawa Charger Sendiri",
        argument: "Kalau baterai habis, siswa bebas colok kabel di tengah lorong kelas.",
        points: 20,
        strength: "weak",
        judgeReply: "Ditolak! Kabel melintang di lorong sangat berbahaya bagi keselamatan.",
        followUp: "Coba pikirkan cara yang aman untuk mengatur perangkat di kelas.",
        tag: "Risiko",
      },
      {
        id: "gd-8",
        title: "Istirahat Mata",
        argument: "Setiap 15 menit melihat layar, siswa harus melihat ke luar jendela sejenak.",
        points: 25,
        strength: "strong",
        judgeReply: "Bijak sekali! Menjaga kesehatan mata wajib dilakukan saat memakai gadget.",
        followUp: "Bagus! Ada sanggahan tambahan soal penggunaan tablet untuk tugas kelompok?",
        tag: "Sehat",
      },
    ],
  },
  {
    id: "kerja-kelompok",
    category: "Pancasila",
    title: "Apakah nilai kerja kelompok harus sama rata untuk semua anggota?",
    openingStatement:
      "Hakim bertanya: Bila satu tim membuat poster, adilkah semua anggota dapat nilai yang sama?",
    cards: [
      {
        id: "kk-1",
        title: "Catat Pembagian Tugas",
        argument: "Setiap anggota menulis bagian kerjanya supaya guru menilai dengan adil.",
        points: 30,
        strength: "strong",
        judgeReply: "Adil dan objektif! Catatan tugas membantu semua anggota bertanggung jawab.",
        followUp: "Bagus! Bagaimana jika ada teman yang kesulitan memahami tugasnya?",
        tag: "Adil",
      },
      {
        id: "kk-2",
        title: "Saling Membantu",
        argument: "Jika ada teman yang lambat, anggota lain wajib membantu bukan memarahinya.",
        points: 25,
        strength: "strong",
        judgeReply: "Sesuai nilai gotong royong Pancasila! Kerja sama adalah kunci tim hebat.",
        followUp: "Lalu, apa yang dilakukan jika teman itu sengaja tidak mau ikut bekerja?",
        tag: "Nilai",
      },
      {
        id: "kk-3",
        title: "Biarkan Satu Orang",
        argument: "Lebih baik satu anak pintar saja yang mengerjakan semuanya biar cepat!",
        points: 25,
        strength: "weak",
        judgeReply: "Keberatan ditolak! Itu tidak adil dan membuat anggota lain tidak belajar.",
        followUp: "Hakim ingin mendengar solusi yang melibatkan seluruh anggota tim!",
        tag: "Curang",
      },
      {
        id: "kk-4",
        title: "Nilai Bonus Aktif",
        argument: "Nilai dasar sama, tapi yang aktif presentasi dan membantu dapat poin bonus.",
        points: 25,
        strength: "strong",
        judgeReply: "Kreatif dan sangat adil! Ini menghargai kerja tim sekaligus usaha pribadi.",
        followUp: "Lawan, setujukah kamu dengan ide nilai dasar ditambah bonus aktif?",
        tag: "Solusi",
      },
      {
        id: "kk-5",
        title: "Hapus Nilai Teman",
        argument: "Kalau tidak suka sama satu teman, coret saja namanya tanpa bicara dulu.",
        points: 20,
        strength: "weak",
        judgeReply: "Kurang tepat! Musyawarah harus diutamakan sebelum mengambil keputusan.",
        followUp: "Sampaikan sanggahan yang menjunjung sikap adil dan saling menghargai!",
        tag: "Opini",
      },
      {
        id: "kk-6",
        title: "Musyawarah Tim",
        argument: "Sebelum mulai, semua anggota berdiskusi memilih peran sesuai keahlian masing-masing.",
        points: 20,
        strength: "strong",
        judgeReply: "Tepat sekali! Musyawarah sejak awal mencegah pertengkaran di akhir.",
        followUp: "Mari lanjutkan: perlukah ada ketua kelompok yang memimpin diskusi?",
        tag: "Fakta",
      },
      {
        id: "kk-7",
        title: "Contek Tim Lain",
        argument: "Supaya semua dapat nilai tinggi, tinggal meniru karya kelompok sebelah.",
        points: 30,
        strength: "weak",
        judgeReply: "Ditolak! Menyontek melanggar kejujuran dan tidak bisa dibenarkan.",
        followUp: "Ayo berikan sanggahan yang jujur dan membangun semangat belajar!",
        tag: "Salah",
      },
      {
        id: "kk-8",
        title: "Evaluasi Jujur",
        argument: "Setelah tugas selesai, tiap anggota memberi nilai jujur untuk kerja teman setim.",
        points: 20,
        strength: "strong",
        judgeReply: "Bagus! Penilaian jujur melatih siswa menghargai usaha satu sama lain.",
        followUp: "Bagaimana mencegah agar penilaian antar teman tidak pilih kasih?",
        tag: "Bukti",
      },
    ],
  },
];

export function shuffleCards(cards: ObjectionCard[]): ObjectionCard[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickRandomTopic(excludeId?: string): ObjectionTopic {
  const pool = excludeId
    ? OBJECTION_TOPICS.filter((t) => t.id !== excludeId)
    : OBJECTION_TOPICS;
  const list = pool.length > 0 ? pool : OBJECTION_TOPICS;
  return list[Math.floor(Math.random() * list.length)];
}

export function dealInitialHands(topic: ObjectionTopic): {
  p1Hand: ObjectionCard[];
  p2Hand: ObjectionCard[];
} {
  const shuffled = shuffleCards(topic.cards);
  const p1Hand = shuffled.slice(0, 3).map((c, i) => ({
    ...c,
    id: `${c.id}-p1-${Date.now()}-${i}`,
  }));
  const p2Hand = shuffled.slice(3, 6).map((c, i) => ({
    ...c,
    id: `${c.id}-p2-${Date.now()}-${i}`,
  }));
  return { p1Hand, p2Hand };
}

export function drawReplacementCard(
  topic: ObjectionTopic,
  existingTitles: string[]
): ObjectionCard {
  const unused = topic.cards.filter((c) => !existingTitles.includes(c.title));
  const pool = unused.length > 0 ? unused : topic.cards;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...picked,
    id: `${picked.id}-r-${Date.now()}-${Math.floor(Math.random() * 999)}`,
  };
}

export function evaluateCardLocally(
  topic: ObjectionTopic,
  card: ObjectionCard,
  existingTitles: string[]
): JudgeVerdict {
  const isValid = card.strength === "strong";
  return {
    isValid,
    pointsDelta: card.points,
    target: isValid ? "opponent" : "self",
    comment: card.judgeReply,
    nextDiscussion: card.followUp,
    replacementCard: drawReplacementCard(topic, existingTitles),
  };
}
