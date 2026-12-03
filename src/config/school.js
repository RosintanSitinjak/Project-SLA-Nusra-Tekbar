export const SCHOOL_INFO = {
  name: 'SLA Nusra Hub',
  fullName: 'Sekolah Lanjutan Advent (SLA) Nusa Tenggara',
  shortName: 'SLA Nusra',
  motto: 'EXCELLENCE IN FAITH',
  tagline: 'Pendidikan Berasrama Unggul Berkarakter untuk Generasi Muda NTT',
  address: 'Jl. Timor Raya Km. 18, Desa Noelbaki, Kec. Kupang Tengah, Kab. Kupang, Nusa Tenggara Timur',
  foundedYear: 1966,
  studentCount: '397',
  websiteOld: 'https://slanusra.sch.id',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Sekolah+Lanjutan+Advent+Nusra+Noelbaki+Kupang',
  smartSchoolUrl: '#smart-school-uikb',
  whatsappNumber: import.meta.env.VITE_SCHOOL_WHATSAPP || '6281236689301',
  email: 'info@slanusra.sch.id',
  academicYear: '2027/2028',
  // Pengaturan Video Tutorial PPDB:
  // - Ubah type ke 'mp4' lalu taruh file video di: public/video/tutorial-ppdb.mp4
  // - Atau ubah type ke 'youtube' lalu isi youtubeEmbedUrl (contoh: 'https://www.youtube.com/embed/KODE_VIDEO')
  tutorialVideo: {
    type: 'mp4', // 'none' | 'mp4' | 'youtube'
    mp4Path: '/video/tutorial-ppdb.mp4',
    youtubeEmbedUrl: '',
  },
}

function readDynamicSchoolProfile() {
  try {
    const raw = localStorage.getItem('slanusra_site_profile_v1')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function buildWhatsAppUrl(customMessage, overrideNumber, overrideYear) {
  const saved = readDynamicSchoolProfile()
  const waNumber = String(
    overrideNumber || saved?.whatsappNumber || SCHOOL_INFO.whatsappNumber
  ).replace(/\D/g, '')
  const year = overrideYear || saved?.academicYear || SCHOOL_INFO.academicYear
  const defaultMsg = `Halo Panitia PPDB SLA Nusra, saya ingin menanyakan informasi pendaftaran murid baru Tahun Ajaran ${year}.`
  const text = encodeURIComponent(customMessage || defaultMsg)
  return `https://wa.me/${waNumber}?text=${text}`
}

export const LEVELS_DATA = {
  smp: {
    id: 'smp',
    code: 'SMP',
    title: 'SMP Advent Nusra',
    subtitle: 'SMP Swasta Advent Nusra 1 Kupang Tengah',
    npsn: '50306554',
    accreditation: 'Terakreditasi B',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    accentBg: 'from-sky-600 to-navy-900',
    description:
      'Membentuk fondasi akademik, kemandirian asrama, literasi digital, serta karakter Kristiani sejak dini dalam lingkungan belajar yang aman dan suportif.',
    highlights: [
      'Pembinaan karakter dan kemandirian berasrama',
      'Pengenalan literasi digital & bahasa Inggris aktif',
      'Bimbingan belajar sore terstruktur bersama pembina asrama',
      'Fasilitas laboratorium IPA, komputer, dan lapangan olahraga',
    ],
    programs: [
      {
        name: 'Kurikulum Merdeka & Karakter Advent',
        desc: 'Pembelajaran terpadu akademik, ibadah harian, dan pembinaan disiplin positif.',
        career: 'Siap lanjut ke jenjang SMA atau SMK unggulan',
      },
      {
        name: 'Kelas Literasi Digital & Bahasa',
        desc: 'Pengenalan komputer dasar, presentasi kreatif, serta klub bahasa Inggris.',
        career: 'Fondasi kuat untuk era teknologi dan komunikasi',
      },
    ],
    extracurriculars: [
      'Pathfinder (Kepanduan Advent)',
      'Paduan Suara & Musik',
      'Futsal & Bola Voli',
      'English Club',
      'Klub Komputer Dasar',
      'Pramuka & Lingkungan Hidup',
    ],
    achievements: [
      'Juara 1 Lomba Cerdas Cermat Museum (LCCM)',
      'Penerima Program BOS Kinerja Sekolah Berprestasi',
      'Aktif dalam kegiatan Kepanduan Pathfinder Daerah Nusa Tenggara',
    ],
  },
  sma: {
    id: 'sma',
    code: 'SMA',
    title: 'SMA Advent Nusra',
    subtitle: 'SMAS Advent Nusra Noelbaki',
    npsn: '50300243',
    accreditation: 'Terakreditasi B',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accentBg: 'from-indigo-600 to-navy-900',
    description:
      'Mempersiapkan lulusan yang unggul dalam akademik, kepemimpinan, dan karakter untuk melanjutkan studi ke perguruan tinggi negeri, swasta, maupun perguruan tinggi Advent.',
    highlights: [
      'Persiapan intensif masuk Perguruan Tinggi (PTN, PTS & Perguruan Tinggi Advent)',
      'Pembinaan kepemimpinan siswa dan pelayanan masyarakat',
      'Lingkungan asrama yang aman, tertib, dan berkarakter',
      'Pembelajaran berbasis proyek dan presentasi ilmiah',
    ],
    programs: [
      {
        name: 'Peminatan Sains & Teknologi (MIPA)',
        desc: 'Pendalaman Matematika, Fisika, Kimia, Biologi, dan Informatika untuk studi lanjut eksakta & kesehatan.',
        career: 'Kedokteran, Keperawatan, Teknik Informatika, Sains',
      },
      {
        name: 'Peminatan Sosial & Humaniora (IPS)',
        desc: 'Pendalaman Ekonomi, Akuntansi, Sosiologi, dan Komunikasi untuk bisnis serta manajemen.',
        career: 'Akuntansi, Manajemen, Hukum, Pendidikan',
      },
    ],
    extracurriculars: [
      'OSIS & Kepemimpinan Pemuda',
      'Tim Publikasi & Jurnalistik Sekolah',
      'Paduan Suara & Vokal Grup',
      'Basket, Futsal & Voli',
      'Debat Bahasa Inggris',
      'Karya Ilmiah Remaja (KIR)',
    ],
    achievements: [
      'Lulusan melanjutkan studi ke berbagai PTN, PTS, dan UNAI Bandung',
      'Aktif berpartisipasi dalam Olimpiade Sains dan festival seni pelajar wilayah Kupang',
      'Pembinaan karakter dan kepemimpinan berasrama sejak tahun 1966',
    ],
  },
  smk: {
    id: 'smk',
    code: 'SMK',
    title: 'SMK Advent Nusra',
    subtitle: 'SMKS Advent Nusra Kupang Tengah',
    npsn: '69894993',
    accreditation: 'Terakreditasi B',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    accentBg: 'from-teal-600 to-navy-900',
    description:
      'Pendidikan vokasi berasrama yang mencetak tenaga terampil siap kerja, siap berwirausaha, dan siap kuliah dengan praktik laboratorium langsung serta magang industri.',
    highlights: [
      'Praktik kejuruan intensif di laboratorium komputer, jaringan, dan ruang praktik kesehatan',
      'Program Praktik Kerja Lapangan (PKL) di instansi & fasilitas kesehatan mitra',
      'Pembentukan etos kerja disiplin khas sekolah berasrama',
      'Sertifikasi kompetensi keahlian sebelum kelulusan',
    ],
    programs: [
      {
        name: 'Teknik Jaringan Komputer & Telekomunikasi (TJKT / TKJ)',
        desc: 'Mempelajari instalasi jaringan komputer, administrasi server, perakitan perangkat keras, serta dasar pengembangan web dan multimedia.',
        career: 'Teknisi Jaringan, IT Support, Web Admin, Wirausaha IT',
      },
      {
        name: 'Layanan Kesehatan (Asisten Keperawatan)',
        desc: 'Mempelajari dasar pelayanan kesehatan, pemeriksaan tanda vital, perawatan pasien dasar, sanitasi medis, dan etika pelayanan kesehatan.',
        career: 'Asisten Perawat Klinik/RS, Layanan Home Care, Lanjut Kuliah Keperawatan',
      },
      {
        name: 'Sistem Informatika, Jaringan & Aplikasi (SIJA) / Farmasi',
        desc: 'Pengembangan kompetensi terapan di bidang sistem informasi jaringan maupun dasar layanan farmasi sesuai program aktif sekolah.',
        career: 'Pengembang Aplikasi, Administrator Sistem, Asisten Tenaga Teknis',
      },
    ],
    extracurriculars: [
      'Klub IT, Jaringan & Publikasi Digital',
      'Palang Merah Remaja (PMR) & Kesehatan',
      'Pathfinder & Pemuda Advent',
      'Musik & Paduan Suara',
      'Futsal & Bola Voli',
      'Kewirausahaan Siswa',
    ],
    achievements: [
      'Aktif mewakili Kabupaten Kupang pada ajang lomba kompetensi siswa tingkat provinsi NTT',
      'Tim Publikasi & Dokumentasi Aktif Kegiatan Sekolah SLA Nusra',
      'Kemitraan PKL aktif dengan klinik, puskesmas, dan instansi mitra di Kupang',
    ],
  },
}

export const SMK_MAJORS = [
  'Teknik Jaringan Komputer & Telekomunikasi (TJKT / TKJ)',
  'Layanan Kesehatan (Asisten Keperawatan)',
  'Sistem Informatika, Jaringan & Aplikasi (SIJA) / Farmasi',
]
