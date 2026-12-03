<script setup>
import { ref, inject, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  X,
  BookOpen,
  PlayCircle,
  CheckCircle2,
  FileText,
  WifiOff,
  ArrowRight,
  MessageCircle,
} from 'lucide-vue-next'
import { SCHOOL_INFO, buildWhatsAppUrl } from '../config/school'

const props = defineProps({
  open: { type: Boolean, default: false },
  initialTab: { type: String, default: 'steps' }, // 'steps' | 'video'
  hideRegisterCta: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])
const router = useRouter()
const dataSaver = inject('dataSaver')

const activeTab = ref(props.initialTab)
const forceShowVideoInDataSaver = ref(false)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      activeTab.value = props.initialTab || 'steps'
      forceShowVideoInDataSaver.value = false
    }
  }
)

const steps = [
  {
    num: 1,
    title: 'Pilih Jenjang & Isi Data Diri',
    desc: 'Pilih SMP, SMA, atau SMK (beserta jurusan), lalu isi nama lengkap, tempat/tanggal lahir, dan asal sekolah.',
  },
  {
    num: 2,
    title: 'Lengkapi Data Orang Tua / Wali',
    desc: 'Masukkan nama orang tua, nomor WhatsApp/HP aktif, dan alamat rumah. Isian tersimpan sementara otomatis jika sinyal putus.',
  },
  {
    num: 3,
    title: 'Unggah 4 Foto Berkas Wajib (Otomatis Ringan)',
    desc: 'Foto KK, Akta, Rapor/Ijazah, dan Pas Foto wajib diunggah dan otomatis dikompres agar ringan serta cepat terkirim.',
  },
  {
    num: 4,
    title: 'Simpan Nomor Pendaftaran & Cek Status',
    desc: 'Setelah dikirim, langsung muncul Nomor Pendaftaran (contoh: SLAN-2026-0004). Pakai nomor itu di menu Cek Status kapan saja.',
  },
]

const requiredDocs = [
  'Kartu Keluarga (KK) - Wajib',
  'Akta Kelahiran - Wajib',
  'Rapor / Ijazah Terakhir - Wajib',
  'Pas Foto Calon Murid - Wajib',
]

function goToRegister() {
  emit('close')
  router.push('/daftar')
}
</script>

<template>
  <div
    v-if="open"
    @click.self="emit('close')"
    class="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
  >
    <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
      <!-- Header Modal -->
      <div class="bg-navy-900 text-white px-6 py-5 flex items-center justify-between gap-4">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Panduan Orang Tua & Calon Murid
          </div>
          <h2 class="text-lg sm:text-xl font-extrabold mt-0.5">
            Cara Mendaftar PPDB Online SLA Nusra
          </h2>
        </div>
        <button
          type="button"
          @click="emit('close')"
          class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer shrink-0"
          aria-label="Tutup panduan"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Switcher 2 Tab -->
      <div class="px-6 pt-5">
        <div class="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
          <button
            type="button"
            @click="activeTab = 'steps'"
            :class="[
              'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer',
              activeTab === 'steps'
                ? 'bg-white text-navy-900 shadow-xs'
                : 'text-slate-600 hover:text-navy-900',
            ]"
          >
            <BookOpen class="w-4 h-4 text-teal-700" />
            <span>Panduan 4 Langkah</span>
          </button>
          <button
            type="button"
            @click="activeTab = 'video'"
            :class="[
              'flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer',
              activeTab === 'video'
                ? 'bg-white text-navy-900 shadow-xs'
                : 'text-slate-600 hover:text-navy-900',
            ]"
          >
            <PlayCircle class="w-4 h-4 text-amber-600" />
            <span>Video Tutorial (±1 Menit)</span>
          </button>
        </div>
      </div>

      <!-- Konten Tab -->
      <div class="p-6 space-y-5">
        <!-- TAB 1: PANDUAN RINGKAS 4 LANGKAH (Ultra-ringan, selalu jalan) -->
        <div v-if="activeTab === 'steps'" class="space-y-5">
          <ol class="space-y-3">
            <li
              v-for="s in steps"
              :key="s.num"
              class="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80"
            >
              <span
                class="w-7 h-7 rounded-full bg-navy-900 text-amber-400 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5"
              >
                {{ s.num }}
              </span>
              <div>
                <div class="font-extrabold text-sm text-navy-900">{{ s.title }}</div>
                <p class="text-xs text-slate-600 mt-0.5 leading-relaxed">{{ s.desc }}</p>
              </div>
            </li>
          </ol>

          <!-- Checklist Berkas -->
          <div class="rounded-2xl bg-teal-50/70 border border-teal-200 p-4 space-y-2">
            <div class="text-xs font-extrabold text-teal-900 flex items-center gap-1.5">
              <FileText class="w-4 h-4 text-teal-700" />
              <span>Berkas yang Perlu Disiapkan (cukup difoto lewat HP):</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-teal-950">
              <div v-for="doc in requiredDocs" :key="doc" class="flex items-center gap-1.5">
                <CheckCircle2 class="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span>{{ doc }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 2: VIDEO TUTORIAL SINGKAT (Ramah Mode Hemat Data) -->
        <div v-else class="space-y-4">
          <!-- Peringatan ramah jika Mode Hemat Data aktif -->
          <div
            v-if="dataSaver && !forceShowVideoInDataSaver"
            class="rounded-2xl bg-teal-50 border border-teal-200 p-6 text-center space-y-3"
          >
            <WifiOff class="w-8 h-8 text-teal-700 mx-auto" />
            <div class="font-extrabold text-sm text-navy-900">
              Mode Hemat Data Sedang Aktif
            </div>
            <p class="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Video tutorial ditahan sementara agar tidak menguras kuota internet Anda. Anda dapat membaca <strong>Panduan 4 Langkah</strong> yang jauh lebih ringan, atau tetap membuka video di bawah.
            </p>
            <div class="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                @click="activeTab = 'steps'"
                class="bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
              >
                Baca Panduan 4 Langkah
              </button>
              <button
                type="button"
                @click="forceShowVideoInDataSaver = true"
                class="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
              >
                Tetap Tampilkan Video
              </button>
            </div>
          </div>

          <!-- Video MP4 Lokal (preload="none" agar tidak sedot kuota sebelum diklik) -->
          <div v-else-if="SCHOOL_INFO.tutorialVideo.type === 'mp4'" class="space-y-2">
            <video
              controls
              preload="none"
              poster="/images/gerbang-slanusra.jpg"
              class="w-full rounded-2xl border border-slate-200 bg-slate-950 aspect-video"
            >
              <source :src="SCHOOL_INFO.tutorialVideo.mp4Path" type="video/mp4" />
              Browser Anda tidak mendukung pemutar video HTML5.
            </video>
            <p class="text-xs text-slate-500 text-center">
              Video demonstrasi singkat alur pendaftaran PPDB online SLA Nusra Hub.
            </p>
          </div>

          <!-- Video YouTube Embed -->
          <div
            v-else-if="SCHOOL_INFO.tutorialVideo.type === 'youtube' && SCHOOL_INFO.tutorialVideo.youtubeEmbedUrl"
            class="space-y-2"
          >
            <div class="aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
              <iframe
                :src="SCHOOL_INFO.tutorialVideo.youtubeEmbedUrl"
                title="Video Tutorial Pendaftaran PPDB SLA Nusra Hub"
                class="w-full h-full"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
              ></iframe>
            </div>
          </div>

          <!-- Placeholder Rapi Sebelum Video Direkam -->
          <div
            v-else
            class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 sm:p-8 text-center space-y-3"
          >
            <div class="w-14 h-14 rounded-2xl bg-navy-900 text-amber-400 mx-auto flex items-center justify-center shadow-sm">
              <PlayCircle class="w-8 h-8" />
            </div>
            <div class="space-y-1">
              <h3 class="font-extrabold text-base text-navy-900">
                Video Tutorial Demonstrasi PPDB (±1 Menit)
              </h3>
              <p class="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Slot pemutar video singkat (pemuatan hemat kuota saat diklik) siap diisi rekaman demo pendaftaran 3 langkah dan cek status.
              </p>
            </div>
            <div class="text-[11px] text-slate-500 bg-white border border-slate-200 rounded-xl px-4 py-2.5 max-w-md mx-auto text-left">
              <strong>Cara memasang video:</strong> taruh file <code>tutorial-ppdb.mp4</code> di folder <code>public/video/</code> lalu ubah <code>tutorialVideo.type</code> menjadi <code>'mp4'</code> (atau <code>'youtube'</code>) pada file <code>src/config/school.js</code>.
            </div>
          </div>
        </div>

        <!-- Footer Modal -->
        <div class="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <a
            :href="buildWhatsAppUrl('Halo Panitia PPDB SLA Nusra, saya butuh panduan pendaftaran murid baru online.')"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-600"
          >
            <MessageCircle class="w-4 h-4" />
            <span>Masih bingung? Tanya via WhatsApp</span>
          </a>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="emit('close')"
              class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
            >
              Tutup
            </button>
            <button
              v-if="!hideRegisterCta"
              type="button"
              @click="goToRegister"
              class="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition"
            >
              <span>Mulai Daftar Sekarang</span>
              <ArrowRight class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
