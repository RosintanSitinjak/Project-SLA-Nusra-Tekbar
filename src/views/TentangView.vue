<script setup>
import { inject, computed } from 'vue'
import {
  Sparkles,
  Target,
  CheckCircle2,
  Clock,
  Users,
  Home,
  Church,
  Utensils,
  Building2,
  Award,
  HeartHandshake,
  MessageCircle,
  ArrowRight,
  GraduationCap,
} from 'lucide-vue-next'
import { SCHOOL_INFO } from '../config/school'

const dataSaver = inject('dataSaver')
const siteProfile = inject('siteProfile')

const missionSteps = [
  'Mewujudkan Pendidikan Advent yang beriman dan suka melayani.',
  'Mengembangkan kemampuan murid agar terampil dalam ilmu pengetahuan dan teknologi.',
  'Memotivasi murid agar kreatif, berprestasi, dan mandiri.',
]

const milestones = [
  {
    year: '1966 - 1967',
    title: 'Pendirian & Awal Operasional',
    desc: 'Disepakati akhir 1966 oleh GMAHK Daerah Nusa Tenggara (dipimpin Pdt. J. S. Maramis), lalu beroperasi 17 Januari 1967 di Amarasi dengan 24 siswa awal dan Direktur pertama Pdt. Notje Sasela.',
  },
  {
    year: '1969',
    title: 'Pindah ke Desa Noelbaki',
    desc: 'Pada 29 September 1969 berpindah ke kawasan Kelapa Tinggi, Desa Noelbaki, Kec. Kupang Tengah sebagai cikal bakal kampus berasrama.',
  },
  {
    year: '1980',
    title: 'Kampus Jl. Timor Raya Km. 18',
    desc: 'Menempati lokasi strategis saat ini di Jl. Timor Raya Km. 18, Noelbaki, yang mudah dijangkau dari seluruh wilayah NTT.',
  },
  {
    year: '1987 - 2000',
    title: 'Pengembangan Asrama & Gedung',
    desc: 'Pembangunan gedung serbaguna, dapur umum, gedung ruang belajar baru, asrama putri, dan rumah guru permanen.',
  },
  {
    year: '2014 - Kini',
    title: 'Terpadu SMP, SMA & SMK',
    desc: 'Membuka SMKS Advent Nusra (Keperawatan & Informatika) sehingga kini melayani tiga jenjang pendidikan terpadu berakreditasi B.',
  },
]

const leaderStyles = [
  { avatarClass: 'bg-navy-900 text-amber-300', badgeClass: 'bg-navy-900/10 text-navy-900' },
  { avatarClass: 'bg-sky-600 text-white', badgeClass: 'bg-sky-50 text-sky-800 border border-sky-200' },
  { avatarClass: 'bg-emerald-600 text-white', badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200' },
  { avatarClass: 'bg-amber-500 text-slate-950', badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200' },
]

function getInitials(name = '') {
  const parts = String(name)
    .replace(/,.*$/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'SN'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const totalEducators = computed(() => {
  const t = Number(siteProfile.value.teacherCount) || 0
  const s = Number(siteProfile.value.staffCount) || 0
  return t + s || 42
})

const leaders = computed(() =>
  (siteProfile.value.leaders || []).map((item, idx) => ({
    ...item,
    initials: getInitials(item.name),
    avatarClass: leaderStyles[idx % leaderStyles.length].avatarClass,
    badgeClass: leaderStyles[idx % leaderStyles.length].badgeClass,
  }))
)

const campusLifePhotos = computed(() => siteProfile.value.campusLifePhotos || [])
const facilities = computed(() => siteProfile.value.facilities || [])
const scholarships = computed(() =>
  (siteProfile.value.scholarships || []).map((item, idx) => ({
    ...item,
    icon: idx % 2 === 0 ? Award : HeartHandshake,
  }))
)

const scholarshipWaHref = computed(() => {
  const num = String(siteProfile.value.whatsappNumber || SCHOOL_INFO.whatsappNumber).replace(/\D/g, '')
  const msg = encodeURIComponent(
    'Halo Staf TU SLA Nusra, saya ingin menanyakan informasi program beasiswa untuk calon murid baru.'
  )
  return `https://wa.me/${num}?text=${msg}`
})

const boardingPillars = [
  {
    icon: Home,
    title: 'Asrama Putra & Putri Terpisah',
    desc: 'Didampingi pembina asrama 24 jam dengan pengawasan lingkungan kampus.',
  },
  {
    icon: Church,
    title: 'Chapel & Pembinaan Rohani',
    desc: 'Sarana ibadah rutin untuk membangun iman dan karakter Kristiani.',
  },
  {
    icon: Utensils,
    title: 'Kantin Sehat Harian',
    desc: 'Menu makanan bergizi seimbang yang disiapkan secara higienis setiap hari.',
  },
]
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
    <!-- Hero Visual Berlatar Foto Kampus -->
    <section class="relative bg-gradient-to-br from-navy-950 via-navy-900 to-[#143773] text-white rounded-3xl p-6 sm:p-10 shadow-lg overflow-hidden">
      <img
        v-if="!dataSaver"
        src="/images/gerbang-slanusra.jpg"
        alt=""
        aria-hidden="true"
        class="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
      />
      <div class="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl pointer-events-none"></div>

      <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        <div class="lg:col-span-7 space-y-4">
          <div class="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full">
            <span>{{ SCHOOL_INFO.motto }} • Terakreditasi B</span>
          </div>

          <h1 class="text-2xl sm:text-4xl font-extrabold leading-tight">
            Tentang Sekolah Lanjutan Advent (SLA) Nusra
          </h1>

          <p class="text-sm sm:text-base text-slate-200 leading-relaxed">
            {{ SCHOOL_INFO.fullName }} adalah lembaga pendidikan berasrama di Noelbaki, Kupang yang menaungi jenjang <strong>SMP, SMA, dan SMK</strong> dalam satu kompleks untuk membentuk karakter Kristiani, keunggulan akademik, dan kemandirian generasi muda NTT.
          </p>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div class="rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
              <div class="text-xl font-extrabold text-amber-300">{{ SCHOOL_INFO.foundedYear }}</div>
              <div class="text-xs text-slate-200">Tahun Berdiri</div>
            </div>
            <div class="rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
              <div class="text-xl font-extrabold text-white">{{ siteProfile.studentCount }}</div>
              <div class="text-xs text-slate-200">Siswa Aktif</div>
            </div>
            <div class="rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
              <div class="text-xl font-extrabold text-white">{{ totalEducators }}</div>
              <div class="text-xs text-slate-200">{{ siteProfile.teacherCount }} Guru &amp; {{ siteProfile.staffCount }} Staf</div>
            </div>
            <div class="rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
              <div class="text-xl font-extrabold text-white">3 Jenjang</div>
              <div class="text-xs text-slate-200">SMP • SMA • SMK</div>
            </div>
          </div>
        </div>

        <!-- Foto Nyata Kegiatan Kampus (otomatis tersembunyi saat Mode Hemat Data) -->
        <div v-if="!dataSaver" class="lg:col-span-5">
          <div class="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
            <img
              src="/images/news-pramuka.webp"
              alt="Kegiatan kebersamaan siswa SMP, SMA, dan SMK SLA Nusra"
              class="w-full h-56 sm:h-64 object-cover"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/15 to-transparent"></div>
            <div class="absolute bottom-3.5 left-4 right-4 text-xs">
              <div class="font-bold text-white text-sm">Satu Keluarga Besar Berasrama</div>
              <div class="text-slate-200 mt-0.5">Pembinaan disiplin, iman &amp; kebersamaan lintas SMP, SMA, dan SMK</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Visi & Misi Resmi -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div class="lg:col-span-5 rounded-3xl bg-navy-900 text-white p-6 sm:p-7 flex flex-col justify-between space-y-5">
        <div class="space-y-3">
          <div class="inline-flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <Sparkles class="w-4 h-4" />
            <span>Visi Sekolah</span>
          </div>
          <blockquote class="text-lg sm:text-xl font-extrabold leading-snug text-white">
            "{{ siteProfile.vision }}"
          </blockquote>
        </div>
        <p class="text-xs text-slate-300 border-t border-white/15 pt-3">
          Berlaku untuk seluruh unit pendidikan SMP, SMA, dan SMK Swasta Advent Nusra.
        </p>
      </div>

      <div class="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 space-y-4">
        <div class="inline-flex items-center gap-2 text-teal-700 text-xs font-bold uppercase tracking-wider">
          <Target class="w-4 h-4" />
          <span>Misi &amp; Langkah Nyata</span>
        </div>
        <p class="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
          "{{ siteProfile.mission }}"
        </p>
        <ul class="space-y-2.5 pt-1">
          <li
            v-for="step in missionSteps"
            :key="step"
            class="flex items-start gap-2.5 text-sm text-slate-600"
          >
            <CheckCircle2 class="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
            <span>{{ step }}</span>
          </li>
        </ul>
      </div>
    </section>

    <!-- Kehidupan Asrama & Fasilitas Kampus (Visual Foto Asli + Ringkasan) -->
    <section class="space-y-6">
      <div>
        <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600">
          <Building2 class="w-3.5 h-3.5" />
          <span>Asrama &amp; Sarana Prasarana</span>
        </span>
        <h2 class="text-2xl font-extrabold text-navy-900 mt-1">
          Kehidupan Asrama &amp; Fasilitas Kampus
        </h2>
        <p class="text-sm text-slate-600 mt-1 max-w-2xl">
          Lingkungan kampus berasrama yang aman, tertib, dan hijau di Noelbaki untuk mendukung belajar serta pembinaan kemandirian siswa dari seluruh NTT.
        </p>
      </div>

      <!-- 3 Kartu Foto Suasana & Fasilitas Asli -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          v-for="card in campusLifePhotos"
          :key="card.title"
          class="group bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-xs flex flex-col"
        >
          <div v-if="!dataSaver" class="relative h-44 bg-slate-200 overflow-hidden">
            <img
              :src="card.image"
              :alt="card.title"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <span class="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-navy-900 shadow-xs">
              {{ card.badge }}
            </span>
          </div>
          <div class="p-5 space-y-1.5 flex-1">
            <span
              v-if="dataSaver"
              class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-navy-900/10 text-navy-900 mb-1"
            >
              {{ card.badge }}
            </span>
            <h3 class="font-extrabold text-navy-900 text-base">{{ card.title }}</h3>
            <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">{{ card.desc }}</p>
          </div>
        </div>
      </div>

      <!-- Pilar Asrama & Daftar Sarana Prasarana -->
      <div class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            v-for="item in boardingPillars"
            :key="item.title"
            class="flex items-start gap-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 p-4"
          >
            <div class="w-10 h-10 rounded-xl bg-navy-900 text-amber-400 flex items-center justify-center shrink-0">
              <component :is="item.icon" class="w-5 h-5" />
            </div>
            <div>
              <h3 class="font-bold text-navy-900 text-sm">{{ item.title }}</h3>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">{{ item.desc }}</p>
            </div>
          </div>
        </div>

        <div class="pt-4 border-t border-slate-100">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Sarana &amp; Prasarana Pendukung
          </div>
          <div class="flex flex-wrap gap-2">
            <span
              v-for="fac in facilities"
              :key="fac"
              class="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80"
            >
              {{ fac }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- Sejarah Singkat (Foto Kampus + Garis Waktu Ringkas) -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
      <div class="lg:col-span-5 space-y-4">
        <div>
          <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600">
            <Clock class="w-3.5 h-3.5" />
            <span>Sejarah Singkat</span>
          </span>
          <h2 class="text-2xl font-extrabold text-navy-900 mt-1">
            Perjalanan SLA Nusra Sejak 1966
          </h2>
          <p class="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Berawal dari 24 siswa di Amarasi hingga tumbuh menjadi kompleks pendidikan berasrama SMP, SMA, dan SMK di Noelbaki, Kupang.
          </p>
        </div>

        <div
          v-if="!dataSaver"
          class="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm"
        >
          <img
            src="/images/gerbang-slanusra.jpg"
            alt="Gerbang Kampus SLA Advent Nusra Noelbaki"
            loading="lazy"
            decoding="async"
            class="w-full h-56 object-cover"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent"></div>
          <div class="absolute bottom-4 left-4 right-4 text-white">
            <span class="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 mb-1.5">
              Berdiri 1966 • Operasional 1967
            </span>
            <div class="text-sm font-bold">Kampus Jl. Timor Raya Km. 18, Noelbaki</div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7">
        <ol class="relative border-l-2 border-slate-200 ml-2 space-y-5">
          <li
            v-for="item in milestones"
            :key="item.year"
            class="pl-6 relative"
          >
            <span class="w-3 h-3 rounded-full bg-amber-400 ring-4 ring-white border border-amber-500 absolute -left-[7px] top-1.5"></span>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-navy-900/8 text-navy-900">
                {{ item.year }}
              </span>
              <h3 class="font-bold text-sm text-navy-900">{{ item.title }}</h3>
            </div>
            <p class="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              {{ item.desc }}
            </p>
          </li>
        </ol>
      </div>
    </section>

    <!-- Pimpinan Sekolah -->
    <section class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <Users class="w-3.5 h-3.5" />
            <span>Pimpinan &amp; Tenaga Pendidik</span>
          </span>
          <h2 class="text-2xl font-extrabold text-navy-900 mt-1">
            Pimpinan Unit SLA Nusra
          </h2>
        </div>
        <p class="text-xs sm:text-sm text-slate-500">
          Didukung oleh <strong>{{ siteProfile.teacherCount }} Guru</strong> dan <strong>{{ siteProfile.staffCount }} Staf</strong> berkualifikasi.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          v-for="leader in leaders"
          :key="leader.role"
          class="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 hover:shadow-sm transition"
        >
          <div class="flex items-center justify-between gap-2">
            <div
              :class="[
                'w-11 h-11 rounded-full font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs',
                leader.avatarClass,
              ]"
            >
              {{ leader.initials }}
            </div>
            <span
              :class="[
                'text-[11px] font-bold px-2.5 py-1 rounded-full',
                leader.badgeClass,
              ]"
            >
              {{ leader.badge }}
            </span>
          </div>
          <div>
            <div class="font-extrabold text-navy-900 text-sm sm:text-base leading-snug">
              {{ leader.name }}
            </div>
            <div class="text-xs text-slate-500 mt-1">
              {{ leader.role }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Program Beasiswa -->
    <section class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <GraduationCap class="w-4 h-4" />
            <span>Dukungan Pendidikan</span>
          </span>
          <h2 class="text-2xl font-extrabold text-navy-900 mt-1">
            Program Beasiswa SLA Nusra
          </h2>
        </div>

        <a
          :href="scholarshipWaHref"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl self-start sm:self-auto transition"
        >
          <MessageCircle class="w-4 h-4" />
          <span>Tanya Info Beasiswa via WhatsApp TU</span>
        </a>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="item in scholarships"
          :key="item.title"
          class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex items-start gap-4"
        >
          <div class="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <component :is="item.icon" class="w-5 h-5" />
          </div>
          <div class="space-y-1">
            <h3 class="font-bold text-navy-900 text-base">{{ item.title }}</h3>
            <p class="text-sm text-slate-600 leading-relaxed">{{ item.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA Bawah -->
    <section class="bg-navy-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
      <div class="space-y-1">
        <h2 class="text-xl sm:text-2xl font-extrabold">
          Siap Bergabung di SLA Nusra?
        </h2>
        <p class="text-slate-300 text-sm max-w-xl">
          Kenali pilihan jenjang SMP, SMA, atau SMK lalu daftar secara online dalam 3 langkah ringan tanpa perlu membuat akun.
        </p>
      </div>
      <div class="flex flex-wrap gap-3 shrink-0">
        <RouterLink
          to="/daftar"
          class="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm px-5 py-2.5 rounded-xl transition"
        >
          <span>Daftar PPDB Sekarang</span>
          <ArrowRight class="w-4 h-4" />
        </RouterLink>
        <RouterLink
          to="/jenjang/smk"
          class="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition"
        >
          <span>Lihat Program Jenjang</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
