<script setup>
import { ref, onMounted, computed, inject } from 'vue'
import {
  ArrowRight,
  Search,
  BookOpen,
  Cpu,
  GraduationCap,
  Calendar,
  X,
  MessageCircle,
  WifiOff,
  ChevronDown,
  ChevronUp,
  Play,
  PlayCircle,
} from 'lucide-vue-next'
import { SCHOOL_INFO, LEVELS_DATA, buildWhatsAppUrl } from '../config/school'
import { fetchPosts, fetchGallery } from '../services/dataService'
import MediaCardImage from '../components/MediaCardImage.vue'

const posts = ref([])
const galleryItems = ref([])
const loadingPosts = ref(true)
const selectedCategory = ref('Semua')
const showAllPosts = ref(false)
const activePost = ref(null)
const dataSaver = inject('dataSaver')
const openTutorial = inject('openTutorial')
const siteProfile = inject('siteProfile')

const categories = ['Semua', 'Berita', 'Prestasi', 'Kegiatan']

const filteredPosts = computed(() => {
  if (selectedCategory.value === 'Semua') return posts.value
  return posts.value.filter((p) => p.category === selectedCategory.value)
})

// Tampilkan 3 berita utama dulu agar halaman Beranda lega & tidak penuh
const visiblePosts = computed(() => {
  if (showAllPosts.value || selectedCategory.value !== 'Semua') {
    return filteredPosts.value
  }
  return filteredPosts.value.slice(0, 3)
})

const levelCards = computed(() => [
  {
    ...LEVELS_DATA.smp,
    icon: BookOpen,
    image: '/images/smp.jpg',
    shortDesc: 'Pembinaan karakter berasrama, literasi digital, dan fondasi akademik.',
    highlightTag: `${siteProfile.value.smpStudents} Siswa`,
  },
  {
    ...LEVELS_DATA.sma,
    icon: GraduationCap,
    image: '/images/sma.jpg',
    shortDesc: 'Peminatan MIPA & IPS untuk persiapan studi lanjut ke perguruan tinggi.',
    highlightTag: `${siteProfile.value.smaStudents} Siswa`,
  },
  {
    ...LEVELS_DATA.smk,
    icon: Cpu,
    image: '/images/smk-tjkt.jpg',
    shortDesc: 'Pendidikan vokasi TJKT/TKJ, Layanan Kesehatan, dan Farmasi/SIJA.',
    highlightTag: `${siteProfile.value.smkStudents} Siswa`,
  },
])

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

onMounted(async () => {
  try {
    const [loadedPosts, loadedGallery] = await Promise.all([
      fetchPosts(),
      fetchGallery(),
    ])
    posts.value = loadedPosts
    galleryItems.value = loadedGallery
  } catch (err) {
    console.error(err)
  } finally {
    loadingPosts.value = false
  }
})
</script>

<template>
  <div>
    <!-- HERO SECTION — Proporsional, lega, dengan nuansa foto kampus halus -->
    <section class="relative bg-gradient-to-br from-navy-950 via-navy-900 to-[#143773] text-white overflow-hidden">
      <img
        v-if="!dataSaver"
        src="/images/gerbang-slanusra.jpg"
        alt=""
        aria-hidden="true"
        class="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none"
      />
      <div
        class="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-400/12 blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-teal-400/12 blur-3xl pointer-events-none"
      ></div>

      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 relative z-10">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div class="lg:col-span-6 space-y-5">
            <div class="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-amber-300 text-xs font-semibold px-3.5 py-1.5 rounded-full">
              <span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              <span>Pendaftaran Murid Baru (PPDB) TA {{ siteProfile.academicYear }} Dibuka</span>
            </div>

            <h1 class="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.15] tracking-tight">
              Masa Depan Cerah
              <span class="block text-amber-400 mt-1">Dimulai di SLA Nusra.</span>
            </h1>

            <p class="text-slate-200/95 text-sm sm:text-[15px] leading-relaxed max-w-lg">
              Sekolah berasrama <strong>SMP, SMA, dan SMK Advent Nusra</strong>. Kenali profil sekolah, daftar online dalam 3 langkah ringan <strong class="text-amber-300 font-black text-base sm:text-[17px] tracking-wide">TANPA LOGIN</strong>, dan pantau status verifikasi langsung dari ponsel.
            </p>

            <!-- CTA Utama -->
            <div class="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
              <RouterLink
                to="/daftar"
                class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-full shadow-lg shadow-amber-500/20 transition"
              >
                <span>Daftar Sekarang</span>
                <ArrowRight class="w-4 h-4" />
              </RouterLink>
              <RouterLink
                to="/cek-status"
                class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm px-5 py-3 rounded-full transition"
              >
                <Search class="w-4 h-4" />
                <span>Cek Status Pendaftaran</span>
              </RouterLink>
            </div>

            <!-- Strip Panduan & Video Tutorial yang Jelas & Ringkas -->
            <div class="pt-0.5">
              <button
                type="button"
                @click="openTutorial('steps')"
                class="w-full sm:w-auto group inline-flex items-center justify-between sm:justify-start gap-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-amber-300/35 hover:border-amber-300/65 px-3.5 py-2.5 text-left transition cursor-pointer shadow-sm"
              >
                <span class="flex items-center gap-3">
                  <span class="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                    <Play class="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                  <span class="leading-tight">
                    <span class="block text-[11px] font-semibold text-amber-300">
                      Bingung cara daftar?
                    </span>
                    <span class="block text-xs sm:text-sm font-bold text-white">
                      Lihat Panduan &amp; Video Tutorial <span class="font-medium text-slate-200">(±1 Menit)</span>
                    </span>
                  </span>
                </span>
                <ArrowRight class="w-4 h-4 text-amber-300 shrink-0 group-hover:translate-x-0.5 transition" />
              </button>
            </div>

            <!-- Statistik Ringkas (Rapi di dalam layar pertama) -->
            <div class="flex flex-wrap items-center gap-x-7 gap-y-2 pt-4 border-t border-white/15 text-xs text-slate-300">
              <div><strong class="text-white text-base font-extrabold">{{ siteProfile.studentCount }}</strong> Siswa Aktif</div>
              <div><strong class="text-white text-base font-extrabold">3</strong> Jenjang Pendidikan</div>
              <div>Berdiri <strong class="text-white text-base font-extrabold">{{ SCHOOL_INFO.foundedYear }}</strong></div>
            </div>
          </div>

          <!-- Foto Gerbang Asli SLA Nusra (Badge ditaruh kiri-atas agar tidak tertutup tombol WhatsApp) -->
          <div class="lg:col-span-6">
            <div
              v-if="dataSaver"
              class="rounded-3xl bg-white/10 border border-white/20 p-7 space-y-3"
            >
              <div class="flex items-center gap-2 text-amber-300 text-xs font-bold">
                <WifiOff class="w-4 h-4" />
                <span>Foto gerbang kampus disembunyikan (Mode Hemat Data)</span>
              </div>
              <div>
                <div class="text-base font-extrabold text-white">Kampus SLA Advent Nusra</div>
                <p class="text-xs text-slate-300 mt-1 leading-relaxed">
                  Jl. Timor Raya Km. 18, Desa Noelbaki, Kec. Kupang Tengah, Kab. Kupang, NTT.
                </p>
              </div>
              <button
                type="button"
                @click="openTutorial('steps')"
                class="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 rounded-xl transition cursor-pointer"
              >
                <PlayCircle class="w-3.5 h-3.5 text-amber-300" />
                <span>Buka Panduan Daftar Ringkas</span>
              </button>
            </div>

            <div
              v-else
              class="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-navy-950"
            >
              <img
                src="/images/gerbang-slanusra.jpg"
                alt="Gerbang Kampus SLA Advent Nusra Noelbaki, Kupang"
                class="w-full h-64 sm:h-[320px] object-cover"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/15 to-transparent"></div>

              <!-- Badge di kiri-atas supaya bersih & bebas tabrakan tombol WA -->
              <span class="absolute top-4 left-4 bg-white/95 text-navy-900 font-bold text-xs px-3.5 py-1.5 rounded-full shadow-sm inline-flex items-center gap-1.5">
                <span>3 Langkah Daftar •</span>
                <strong class="font-black text-navy-950 text-[13px] tracking-wide uppercase">TANPA LOGIN</strong>
              </span>

              <div class="absolute bottom-4 left-5 right-5 text-xs">
                <div class="font-bold text-white text-sm">Kampus SLA Advent Nusra</div>
                <div class="text-slate-300 mt-0.5">Jl. Timor Raya Km. 18, Noelbaki, Kupang</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3 JENJANG PENDIDIKAN — Ruang napas lebih lega -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-16">
      <div class="text-center max-w-xl mx-auto mb-8 space-y-1.5">
        <span class="text-xs font-bold uppercase tracking-wider text-teal-700">
          Satu Kompleks, Tiga Jenjang
        </span>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-navy-900">
          Pilih Jenjang Pendidikan
        </h2>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <RouterLink
          v-for="lvl in levelCards"
          :key="lvl.id"
          :to="`/jenjang/${lvl.id}`"
          class="group bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-navy-700/40 hover:shadow-lg transition flex flex-col justify-between"
        >
          <div>
            <!-- Foto Asli Unit Pendidikan (otomatis tersembunyi di Mode Hemat Data) -->
            <div v-if="!dataSaver" class="relative h-44 bg-slate-200 overflow-hidden">
              <img
                :src="lvl.image"
                :alt="lvl.title"
                loading="lazy"
                decoding="async"
                class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-navy-950/15 to-transparent"></div>
              <span class="absolute top-3 left-3 inline-flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 shadow-xs">
                <component :is="lvl.icon" class="w-3.5 h-3.5" />
                <span>Jenjang {{ lvl.code }}</span>
              </span>
              <span class="absolute bottom-3 right-3 text-[11px] font-bold text-white bg-navy-950/75 backdrop-blur-xs px-2.5 py-1 rounded-full">
                {{ lvl.highlightTag }}
              </span>
            </div>

            <div class="p-6 space-y-2.5">
              <div v-if="dataSaver" class="flex items-center justify-between pb-1">
                <div class="w-9 h-9 rounded-xl bg-navy-900/10 text-navy-900 flex items-center justify-center">
                  <component :is="lvl.icon" class="w-4 h-4" />
                </div>
                <span class="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  {{ lvl.highlightTag }}
                </span>
              </div>
              <h3 class="text-lg font-extrabold text-navy-900 group-hover:text-navy-700">
                {{ lvl.title }}
              </h3>
              <p class="text-sm text-slate-600 leading-relaxed">
                {{ lvl.shortDesc }}
              </p>
            </div>
          </div>

          <div class="px-6 pb-6 pt-1">
            <div class="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 group-hover:text-amber-600 transition">
              <span>Lihat Profil &amp; Program {{ lvl.code }}</span>
              <ArrowRight class="w-4 h-4 group-hover:translate-x-1 transition" />
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- KABAR & KEGIATAN TERBARU — Default 3 kartu (1 baris lega) dengan foto asli slanusra.sch.id -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-14">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span class="text-xs font-bold uppercase tracking-wider text-teal-700">
            Kabar Kampus SLA Nusra
          </span>
          <h2 class="text-2xl font-extrabold text-navy-900 mt-0.5">
            Berita & Kegiatan Terbaru
          </h2>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="cat in categories"
            :key="cat"
            type="button"
            @click="selectedCategory = cat"
            :class="[
              'px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer',
              selectedCategory === cat
                ? 'bg-navy-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100',
            ]"
          >
            {{ cat }}
          </button>
        </div>
      </div>

      <div v-if="loadingPosts" class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div v-for="n in 3" :key="n" class="h-64 rounded-2xl bg-slate-200 animate-pulse"></div>
      </div>

      <div
        v-else-if="visiblePosts.length === 0"
        class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm"
      >
        Belum ada konten untuk kategori ini.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <article
          v-for="post in visiblePosts"
          :key="post.id"
          @click="activePost = post"
          class="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition cursor-pointer flex flex-col"
        >
          <MediaCardImage
            :image-url="post.image_url"
            :category="post.category"
            :jenjang="post.jenjang"
            :theme="post.theme"
            :title="post.title"
            :is-sample="Boolean(post.isSample)"
          />
          <div class="p-5 flex-1 flex flex-col justify-between space-y-3">
            <div>
              <div class="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                <Calendar class="w-3.5 h-3.5" />
                <span>{{ formatDate(post.published_at) }}</span>
              </div>
              <h3 class="font-extrabold text-navy-900 text-base leading-snug group-hover:text-teal-700 transition mb-2 line-clamp-2">
                {{ post.title }}
              </h3>
              <p class="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                {{ post.summary }}
              </p>
            </div>
            <div class="text-xs font-bold text-teal-700 inline-flex items-center gap-1">
              <span>Baca selengkapnya</span>
              <ArrowRight class="w-3.5 h-3.5" />
            </div>
          </div>
        </article>
      </div>

      <!-- Tombol Lihat Semua Berita (supaya default tetap rapi 1 baris) -->
      <div
        v-if="selectedCategory === 'Semua' && filteredPosts.length > 3"
        class="mt-6 text-center"
      >
        <button
          type="button"
          @click="showAllPosts = !showAllPosts"
          class="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 bg-white hover:bg-slate-100 border border-slate-200 px-5 py-2.5 rounded-xl transition cursor-pointer"
        >
          <span>{{ showAllPosts ? 'Tampilkan Lebih Ringkas' : `Lihat Semua Berita (${filteredPosts.length})` }}</span>
          <ChevronUp v-if="showAllPosts" class="w-4 h-4" />
          <ChevronDown v-else class="w-4 h-4" />
        </button>
      </div>
    </section>

    <!-- GALERI UNIT PENDIDIKAN — Bersih, foto asli slanusra.sch.id, tanpa pengulangan -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-14">
      <div class="mb-5">
        <span class="text-xs font-bold uppercase tracking-wider text-amber-600">
          Galeri Kampus
        </span>
        <h2 class="text-2xl font-extrabold text-navy-900 mt-0.5">
          Suasana Belajar di SLA Nusra
        </h2>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          v-for="item in galleryItems"
          :key="item.title"
          class="rounded-2xl overflow-hidden border border-slate-200 bg-white"
        >
          <div v-if="!dataSaver" class="relative h-36 sm:h-40 bg-slate-200 overflow-hidden">
            <img
              :src="item.image"
              :alt="item.title"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover hover:scale-105 transition duration-300"
            />
          </div>
          <div class="px-3.5 py-3 flex items-center justify-between gap-2">
            <span class="font-bold text-xs sm:text-sm text-navy-900 truncate">{{ item.title }}</span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
              {{ item.tag }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA BANNER BAWAH — Ramping & bersih -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-14">
      <div class="bg-navy-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div class="space-y-1 max-w-xl">
          <h2 class="text-xl sm:text-2xl font-extrabold">
            Siap Mendaftar di SLA Nusra?
          </h2>
          <p class="text-sm text-slate-300">
            Jika mengalami kendala jaringan saat mengunggah berkas, orang tua tetap dapat mendaftar dan dibantu staf TU melalui WhatsApp atau saat hadir di sekolah.
          </p>
        </div>

        <div class="flex flex-wrap gap-3 shrink-0">
          <RouterLink
            to="/daftar"
            class="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm px-5 py-3 rounded-xl transition"
          >
            <span>Mulai Daftar</span>
            <ArrowRight class="w-4 h-4" />
          </RouterLink>
          <a
            :href="buildWhatsAppUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-5 py-3 rounded-xl transition"
          >
            <MessageCircle class="w-4 h-4" />
            <span>Tanya WhatsApp</span>
          </a>
        </div>
      </div>
    </section>

    <!-- MODAL BACA BERITA -->
    <div
      v-if="activePost"
      @click.self="activePost = null"
      class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div class="relative">
          <MediaCardImage
            :image-url="activePost.image_url"
            :category="activePost.category"
            :jenjang="activePost.jenjang"
            :theme="activePost.theme"
            :title="activePost.title"
            :is-sample="Boolean(activePost.isSample)"
          />
          <button
            type="button"
            @click="activePost = null"
            class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-800 flex items-center justify-center shadow-md cursor-pointer"
            aria-label="Tutup berita"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="p-6 sm:p-8 space-y-4">
          <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span class="font-bold text-teal-700">{{ activePost.category }}</span>
            <span>•</span>
            <span>Jenjang {{ activePost.jenjang }}</span>
            <span>•</span>
            <span>{{ formatDate(activePost.published_at) }}</span>
          </div>
          <h3 class="text-xl sm:text-2xl font-extrabold text-navy-900 leading-snug">
            {{ activePost.title }}
          </h3>
          <p class="text-slate-700 leading-relaxed whitespace-pre-line">
            {{ activePost.content }}
          </p>
          <div class="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span class="text-xs text-slate-500">Sumber: {{ activePost.author_name }}</span>
            <RouterLink
              to="/daftar"
              @click="activePost = null"
              class="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm px-4 py-2 rounded-xl"
            >
              <span>Daftar Murid Baru</span>
              <ArrowRight class="w-4 h-4" />
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
