<script setup>
import { ref, computed, watch, onMounted, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  CheckCircle2,
  Award,
  Sparkles,
  Briefcase,
  ArrowRight,
  MessageCircle,
  BookOpen,
  GraduationCap,
  Cpu,
} from 'lucide-vue-next'
import { LEVELS_DATA, buildWhatsAppUrl } from '../config/school'
import { fetchPosts, fetchLevelExtras } from '../services/dataService'
import MediaCardImage from '../components/MediaCardImage.vue'

const route = useRoute()
const router = useRouter()
const dataSaver = inject('dataSaver')

const levelPhotoMap = {
  smp: {
    image: '/images/smp.jpg',
    caption: 'Siswa berprestasi SMP Advent Nusra',
  },
  sma: {
    image: '/images/sma.jpg',
    caption: 'Suasana belajar di unit SMA Advent Nusra',
  },
  smk: {
    image: '/images/smk-tjkt.jpg',
    caption: 'Praktik kejuruan di SMK Advent Nusra',
  },
}

const programPhotosByLevel = {
  smp: ['/images/news-pramuka.webp', '/images/news-tka.webp'],
  sma: ['/images/news-tka.webp', '/images/news-penjelajahan.webp'],
  smk: ['/images/smk-tjkt.jpg', '/images/smk-kesehatan.jpg', '/images/smk-farmasi.jpg'],
}

const validKeys = ['smp', 'sma', 'smk']
const activeKey = ref(
  validKeys.includes(route.params.level?.toLowerCase())
    ? route.params.level.toLowerCase()
    : 'smk'
)
const levelPosts = ref([])
const levelExtras = ref(null)

const currentLevel = computed(() => {
  const base = LEVELS_DATA[activeKey.value]
  const extra = levelExtras.value?.[activeKey.value]
  if (!extra) return base
  return {
    ...base,
    extracurriculars: extra.extracurriculars || base.extracurriculars,
    achievements: extra.achievements || base.achievements,
  }
})

const tabs = [
  { key: 'smp', label: 'SMP Advent Nusra', icon: BookOpen },
  { key: 'sma', label: 'SMA Advent Nusra', icon: GraduationCap },
  { key: 'smk', label: 'SMK Advent Nusra', icon: Cpu },
]

function selectLevel(key) {
  activeKey.value = key
  router.replace(`/jenjang/${key}`)
}

async function loadLevelPosts() {
  try {
    levelPosts.value = await fetchPosts(currentLevel.value.code)
  } catch (err) {
    console.error(err)
  }
}

watch(
  () => route.params.level,
  (val) => {
    const k = val?.toLowerCase()
    if (validKeys.includes(k)) {
      activeKey.value = k
    }
  }
)

watch(activeKey, loadLevelPosts)
onMounted(async () => {
  levelExtras.value = await fetchLevelExtras()
  await loadLevelPosts()
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
    <!-- Header & Tab Selector Jenjang -->
    <div class="space-y-5">
      <div>
        <span class="text-xs font-bold uppercase tracking-wider text-teal-700">
          Profil Pendidikan SLA Nusra
        </span>
        <h1 class="text-2xl sm:text-4xl font-extrabold text-navy-900 mt-1">
          Pilih Jenjang Pendidikan
        </h1>
        <p class="text-sm sm:text-base text-slate-600 mt-1">
          Kenali profil, program keahlian, ekstrakurikuler, dan prestasi tiap jenjang di kompleks SLA Nusra.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          @click="selectLevel(tab.key)"
          :class="[
            'flex items-center justify-center sm:justify-start gap-3 px-5 py-4 rounded-2xl font-bold text-sm sm:text-base border transition cursor-pointer',
            activeKey === tab.key
              ? 'bg-navy-900 text-white border-navy-900 shadow-lg'
              : 'bg-white text-slate-700 border-slate-200 hover:border-navy-700/40 hover:bg-slate-50',
          ]"
        >
          <component
            :is="tab.icon"
            :class="['w-5 h-5', activeKey === tab.key ? 'text-amber-400' : 'text-navy-900']"
          />
          <span>{{ tab.label }}</span>
        </button>
      </div>
    </div>

    <!-- Banner Profil Jenjang Aktif dengan Foto Unit Asli -->
    <div
      :class="[
        'rounded-3xl bg-gradient-to-br text-white p-6 sm:p-9 shadow-xl overflow-hidden',
        currentLevel.accentBg,
      ]"
    >
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        <div :class="['space-y-4', dataSaver ? 'lg:col-span-12' : 'lg:col-span-7']">
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span class="bg-amber-400 text-slate-950 px-3 py-1 rounded-full">
              Jenjang {{ currentLevel.code }}
            </span>
            <span class="bg-white/15 px-3 py-1 rounded-full">
              NPSN: {{ currentLevel.npsn }}
            </span>
            <span class="bg-white/15 px-3 py-1 rounded-full">
              {{ currentLevel.accreditation }}
            </span>
          </div>
          <div>
            <h2 class="text-2xl sm:text-3xl font-extrabold">{{ currentLevel.title }}</h2>
            <p class="text-sm text-white/80 font-medium mt-0.5">{{ currentLevel.subtitle }}</p>
          </div>
          <p class="text-sm sm:text-base text-slate-100 leading-relaxed">
            {{ currentLevel.description }}
          </p>

          <div class="flex flex-wrap gap-3 pt-1">
            <RouterLink
              :to="{ path: '/daftar', query: { jenjang: currentLevel.code } }"
              class="inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-5 py-3 rounded-xl shadow-md transition text-sm"
            >
              <span>Daftar {{ currentLevel.code }} Sekarang</span>
              <ArrowRight class="w-4 h-4" />
            </RouterLink>
            <a
              :href="buildWhatsAppUrl(`Halo Panitia PPDB SLA Nusra, saya ingin bertanya tentang pendaftaran jenjang ${currentLevel.code} Advent Nusra.`)"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold px-5 py-3 rounded-xl transition text-sm"
            >
              <MessageCircle class="w-4 h-4" />
              <span>Tanya Info {{ currentLevel.code }}</span>
            </a>
          </div>
        </div>

        <!-- Foto Asli Unit Pendidikan (otomatis tersembunyi di Mode Hemat Data) -->
        <div v-if="!dataSaver && levelPhotoMap[activeKey]" class="lg:col-span-5">
          <div class="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
            <img
              :src="levelPhotoMap[activeKey].image"
              :alt="currentLevel.title"
              class="w-full h-56 sm:h-64 object-cover"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent"></div>
            <div class="absolute bottom-3 left-4 right-4 text-xs font-semibold text-white">
              {{ levelPhotoMap[activeKey].caption }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Program Keahlian / Peminatan -->
    <section class="space-y-4">
      <div class="flex items-center gap-2">
        <Briefcase class="w-5 h-5 text-teal-700" />
        <h3 class="text-xl sm:text-2xl font-extrabold text-navy-900">
          {{ activeKey === 'smk' ? 'Program Keahlian (Jurusan) SMK' : 'Program Pembelajaran & Peminatan' }}
        </h3>
      </div>

      <div :class="['grid grid-cols-1 gap-5', activeKey === 'smk' ? 'md:grid-cols-3' : 'md:grid-cols-2']">
        <div
          v-for="(prog, idx) in currentLevel.programs"
          :key="prog.name"
          class="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
        >
          <div
            v-if="!dataSaver && programPhotosByLevel[activeKey]?.[idx]"
            class="h-44 bg-slate-200 overflow-hidden"
          >
            <img
              :src="programPhotosByLevel[activeKey][idx]"
              :alt="prog.name"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
          </div>
          <div class="p-6 space-y-3 flex-1 flex flex-col justify-between">
            <div class="space-y-2">
              <h4 class="text-lg font-extrabold text-navy-900">{{ prog.name }}</h4>
              <p class="text-sm text-slate-600 leading-relaxed">{{ prog.desc }}</p>
            </div>
            <div class="pt-3 border-t border-slate-100 text-xs">
              <span class="font-bold text-teal-700">Prospek / Lanjutan: </span>
              <span class="text-slate-700">{{ prog.career }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Keunggulan, Ekstrakurikuler & Prestasi -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Keunggulan -->
      <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 class="font-extrabold text-lg text-navy-900 flex items-center gap-2">
          <CheckCircle2 class="w-5 h-5 text-teal-600" />
          <span>Keunggulan {{ currentLevel.code }}</span>
        </h3>
        <ul class="space-y-2.5 text-sm text-slate-700">
          <li v-for="item in currentLevel.highlights" :key="item" class="flex items-start gap-2">
            <span class="w-1.5 h-1.5 rounded-full bg-teal-600 mt-2 shrink-0"></span>
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>

      <!-- Ekstrakurikuler -->
      <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 class="font-extrabold text-lg text-navy-900 flex items-center gap-2">
          <Sparkles class="w-5 h-5 text-amber-500" />
          <span>Ekstrakurikuler</span>
        </h3>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="ekskul in currentLevel.extracurriculars"
            :key="ekskul"
            class="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
          >
            {{ ekskul }}
          </span>
        </div>
      </div>

      <!-- Prestasi -->
      <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 class="font-extrabold text-lg text-navy-900 flex items-center gap-2">
          <Award class="w-5 h-5 text-indigo-600" />
          <span>Sorotan Prestasi</span>
        </h3>
        <ul class="space-y-3 text-sm text-slate-700">
          <li
            v-for="ach in currentLevel.achievements"
            :key="ach"
            class="flex items-start gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100"
          >
            <Award class="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>{{ ach }}</span>
          </li>
        </ul>
      </div>
    </div>

    <!-- Berita Khusus Jenjang -->
    <section v-if="levelPosts.length > 0" class="space-y-4 pt-2">
      <h3 class="text-xl font-extrabold text-navy-900">
        Kabar & Kegiatan {{ currentLevel.title }}
      </h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div
          v-for="post in levelPosts"
          :key="post.id"
          class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
        >
          <MediaCardImage
            :image-url="post.image_url"
            :category="post.category"
            :jenjang="post.jenjang"
            :theme="post.theme"
            :title="post.title"
            :is-sample="Boolean(post.isSample)"
          />
          <div class="p-5 space-y-2">
            <h4 class="font-extrabold text-navy-900 text-base">{{ post.title }}</h4>
            <p class="text-sm text-slate-600 leading-relaxed">{{ post.summary }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
