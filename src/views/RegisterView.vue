<script setup>
import { ref, reactive, computed, watch, onMounted, inject } from 'vue'
import { useRoute } from 'vue-router'
import {
  User,
  Users,
  FileUp,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Copy,
  Check,
  MessageCircle,
  Search,
  AlertCircle,
  Wifi,
  Trash2,
  PlayCircle,
} from 'lucide-vue-next'
import { SCHOOL_INFO, SMK_MAJORS, buildWhatsAppUrl } from '../config/school'
import { submitApplication, getLastDeviceRegistration } from '../services/dataService'
import { compressImageFile } from '../services/imageCompressor'
import TutorialModal from '../components/TutorialModal.vue'

const DRAFT_KEY = 'slanusra_ppdb_draft_v1'
const route = useRoute()
const siteProfile = inject('siteProfile', null)

const step = ref(1)
const submitting = ref(false)
const errors = reactive({})
const submittedResult = ref(null)
const duplicateInfo = ref(null)
const lastDeviceReg = ref(null)
const copied = ref(false)
const draftRestored = ref(false)
const draftSavedAt = ref('')
const compressingField = ref('')
const tutorialOpen = ref(false)

const form = reactive({
  jenjang: 'SMK',
  jurusan: SMK_MAJORS[0],
  boarding_option: 'Asrama',
  full_name: '',
  birth_place: '',
  birth_date: '',
  gender: 'Laki-laki',
  origin_school: '',
  parent_name: '',
  parent_phone: '',
  parent_job: '',
  address: '',
  documents: {
    kk: { name: '', sizeKb: 0, uploaded: false, preview: '' },
    akta: { name: '', sizeKb: 0, uploaded: false, preview: '' },
    rapor: { name: '', sizeKb: 0, uploaded: false, preview: '' },
    foto: { name: '', sizeKb: 0, uploaded: false, preview: '' },
  },
})

const docFields = [
  { key: 'kk', label: 'Kartu Keluarga (KK)', required: true, hint: 'Wajib unggah foto/scan KK asli (otomatis dikompres)' },
  { key: 'akta', label: 'Akta Kelahiran', required: true, hint: 'Wajib unggah foto/scan Akta Kelahiran calon murid' },
  { key: 'rapor', label: 'Rapor / Ijazah Terakhir', required: true, hint: 'Wajib unggah foto/scan Rapor semester terakhir atau Ijazah' },
  { key: 'foto', label: 'Pas Foto Calon Murid', required: true, hint: 'Wajib unggah pas foto wajah jelas calon murid' },
]

const uploadedDocsCount = computed(
  () => docFields.filter((doc) => form.documents[doc.key]?.uploaded).length
)

const stepsMeta = [
  { num: 1, title: 'Data Diri', icon: User },
  { num: 2, title: 'Data Orang Tua', icon: Users },
  { num: 3, title: 'Dokumen & Kirim', icon: FileUp },
]

const NAME_REGEX = /^[A-Za-zÀ-ÿ\s.,'-]+$/
const PLACE_REGEX = /^[A-Za-zÀ-ÿ\s.,'-]+$/
const JOB_REGEX = /^[A-Za-zÀ-ÿ\s/.,'-]+$/
const PHONE_REGEX = /^(08|628)\d{8,13}$/

const todayDate = new Date()
const maxBirthDate = new Date(
  todayDate.getFullYear() - 10,
  todayDate.getMonth(),
  todayDate.getDate()
)
  .toISOString()
  .slice(0, 10)
const minBirthDate = new Date(
  todayDate.getFullYear() - 25,
  todayDate.getMonth(),
  todayDate.getDate()
)
  .toISOString()
  .slice(0, 10)

function countLetters(text = '') {
  return String(text).replace(/[^A-Za-zÀ-ÿ]/g, '').length
}

function getAgeYears(dateStr) {
  if (!dateStr) return null
  const dob = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(dob.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  const monthDiff = now.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1
  }
  return age
}

function onPhoneInput(event) {
  const digitsOnly = String(event.target.value || '').replace(/\D/g, '').slice(0, 15)
  form.parent_phone = digitsOnly
  event.target.value = digitsOnly
  delete errors.parent_phone
}

function clearErrors() {
  Object.keys(errors).forEach((k) => delete errors[k])
}

function validateStep(currentStep) {
  clearErrors()
  if (currentStep === 1) {
    if (!form.jenjang) errors.jenjang = 'Pilih jenjang pendidikan.'
    if (form.jenjang === 'SMK' && !form.jurusan) errors.jurusan = 'Pilih jurusan SMK.'
    if (!form.boarding_option) errors.boarding_option = 'Pilih status tinggal.'

    const cleanFullName = form.full_name.trim()
    if (!cleanFullName || countLetters(cleanFullName) < 3) {
      errors.full_name = 'Masukkan nama lengkap calon murid (minimal 3 huruf).'
    } else if (!NAME_REGEX.test(cleanFullName)) {
      errors.full_name = 'Nama calon murid hanya boleh berisi huruf (tidak boleh angka atau simbol).'
    }

    const cleanPlace = form.birth_place.trim()
    if (!cleanPlace || countLetters(cleanPlace) < 2) {
      errors.birth_place = 'Masukkan tempat lahir yang valid.'
    } else if (!PLACE_REGEX.test(cleanPlace)) {
      errors.birth_place = 'Tempat lahir hanya boleh berisi huruf (tidak boleh angka atau simbol).'
    }

    if (!form.birth_date) {
      errors.birth_date = 'Pilih tanggal lahir.'
    } else {
      const age = getAgeYears(form.birth_date)
      if (age === null || age < 0) {
        errors.birth_date = 'Tanggal lahir tidak valid atau melebihi tanggal hari ini.'
      } else if (age < 10 || age > 25) {
        errors.birth_date = 'Tanggal lahir harus sesuai rentang usia pelajar SMP/SMA/SMK (10-25 tahun).'
      }
    }

    if (!form.gender) errors.gender = 'Pilih jenis kelamin.'

    const cleanSchool = form.origin_school.trim()
    if (!cleanSchool || cleanSchool.length < 3 || countLetters(cleanSchool) < 3) {
      errors.origin_school = 'Masukkan nama asal sekolah yang valid (misal: SMPN 1 Kupang Tengah).'
    }
  }

  if (currentStep === 2) {
    const cleanParentName = form.parent_name.trim()
    if (!cleanParentName || countLetters(cleanParentName) < 3) {
      errors.parent_name = 'Masukkan nama orang tua / wali (minimal 3 huruf).'
    } else if (!NAME_REGEX.test(cleanParentName)) {
      errors.parent_name = 'Nama orang tua / wali hanya boleh berisi huruf (tidak boleh angka atau simbol).'
    }

    const cleanPhone = form.parent_phone.trim()
    if (!cleanPhone) {
      errors.parent_phone = 'Masukkan nomor HP/WhatsApp aktif.'
    } else if (!/^\d+$/.test(cleanPhone)) {
      errors.parent_phone = 'Nomor HP/WhatsApp hanya boleh berisi angka (0-9).'
    } else if (!PHONE_REGEX.test(cleanPhone)) {
      errors.parent_phone = 'Nomor HP/WhatsApp harus diawali 08 atau 628 (10-15 digit angka).'
    }

    const cleanJob = form.parent_job.trim()
    if (!cleanJob || countLetters(cleanJob) < 2) {
      errors.parent_job = 'Masukkan pekerjaan orang tua / wali.'
    } else if (!JOB_REGEX.test(cleanJob)) {
      errors.parent_job = 'Pekerjaan orang tua hanya boleh berisi huruf (tidak boleh angka).'
    }

    const cleanAddress = form.address.trim()
    if (!cleanAddress || cleanAddress.length < 8 || countLetters(cleanAddress) < 5) {
      errors.address = 'Masukkan alamat tempat tinggal yang jelas dan lengkap (minimal 8 karakter).'
    }
  }

  if (currentStep === 3) {
    if (!form.documents.kk.uploaded) {
      errors.kk = 'Wajib unggah foto Kartu Keluarga (KK).'
    }
    if (!form.documents.akta.uploaded) {
      errors.akta = 'Wajib unggah foto Akta Kelahiran.'
    }
    if (!form.documents.rapor.uploaded) {
      errors.rapor = 'Wajib unggah foto Rapor / Ijazah terakhir.'
    }
    if (!form.documents.foto.uploaded) {
      errors.foto = 'Wajib unggah Pas Foto calon murid.'
    }
    if (Object.keys(errors).length > 0) {
      errors.submit = 'Seluruh 4 berkas wajib diunggah terlebih dahulu sebelum mengirim pendaftaran.'
    }
  }

  return Object.keys(errors).length === 0
}

function nextStep() {
  if (validateStep(step.value)) {
    step.value += 1
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function prevStep() {
  clearErrors()
  step.value = Math.max(1, step.value - 1)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function handleFileChange(docKey, event) {
  const file = event.target.files?.[0]
  if (!file) return
  compressingField.value = docKey
  try {
    const compressed = await compressImageFile(file, { maxWidth: 960, quality: 0.7 })
    form.documents[docKey] = {
      name: compressed.name,
      sizeKb: compressed.sizeKb,
      originalSizeKb: compressed.originalSizeKb,
      uploaded: true,
      preview: compressed.preview,
    }
    delete errors[docKey]
  } catch (err) {
    errors[docKey] = err.message || 'Gagal memproses file.'
  } finally {
    compressingField.value = ''
  }
}

function removeFile(docKey) {
  form.documents[docKey] = { name: '', sizeKb: 0, uploaded: false, preview: '' }
}

async function handleSubmit() {
  if (!validateStep(1)) {
    step.value = 1
    return
  }
  if (!validateStep(2)) {
    step.value = 2
    return
  }
  if (!validateStep(3)) return
  submitting.value = true
  duplicateInfo.value = null
  try {
    const jurusanFinal =
      form.jenjang === 'SMK'
        ? form.jurusan
        : form.jenjang === 'SMA'
          ? 'Umum / Peminatan SMA'
          : 'Kurikulum SMP'

    const activeAcademicYear =
      siteProfile?.value?.academicYear || SCHOOL_INFO.academicYear

    const res = await submitApplication({
      ...form,
      jurusan: jurusanFinal,
      academic_year: activeAcademicYear,
    })
    if (res?.duplicate) {
      duplicateInfo.value = res.existing
      return
    }
    submittedResult.value = res
    lastDeviceReg.value = res
    localStorage.removeItem(DRAFT_KEY)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    errors.submit = err.message || 'Gagal menyimpan pendaftaran. Silakan coba lagi.'
  } finally {
    submitting.value = false
  }
}

async function copyRegNumber() {
  if (!submittedResult.value?.registration_number) return
  try {
    await navigator.clipboard.writeText(submittedResult.value.registration_number)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    // fallback ignore
  }
}

// Simpan otomatis draf formulir (membantu jika koneksi putus — K2/B04)
watch(
  () => ({
    jenjang: form.jenjang,
    jurusan: form.jurusan,
    boarding_option: form.boarding_option,
    full_name: form.full_name,
    birth_place: form.birth_place,
    birth_date: form.birth_date,
    gender: form.gender,
    origin_school: form.origin_school,
    parent_name: form.parent_name,
    parent_phone: form.parent_phone,
    parent_job: form.parent_job,
    address: form.address,
  }),
  (val) => {
    if (!submittedResult.value) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(val))
      if (val.full_name || val.parent_name || val.origin_school) {
        draftSavedAt.value = new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })
      }
    }
  },
  { deep: true }
)

onMounted(() => {
  lastDeviceReg.value = getLastDeviceRegistration()

  // Muat draf bila sebelumnya terputus jaringan
  try {
    const saved = localStorage.getItem(DRAFT_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (parsed.full_name || parsed.parent_name) {
        Object.assign(form, parsed)
        draftRestored.value = true
      }
    }
  } catch {
    // ignore
  }

  // Jika datang dari tombol "Daftar SMP/SMA/SMK Sekarang"
  const qJenjang = route.query.jenjang?.toString().toUpperCase()
  if (['SMP', 'SMA', 'SMK'].includes(qJenjang)) {
    form.jenjang = qJenjang
  }
})
</script>

<template>
  <div class="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
    <!-- HALAMAN SUKSES & NOMOR PENDAFTARAN -->
    <div
      v-if="submittedResult"
      class="bg-white rounded-3xl border border-emerald-200 shadow-xl p-6 sm:p-10 text-center space-y-6"
    >
      <div class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
        <CheckCircle2 class="w-9 h-9" />
      </div>

      <div class="space-y-2">
        <span class="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Pendaftaran Berhasil Tercatat!
        </span>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">
          Terima Kasih, {{ submittedResult.full_name }}
        </h1>
        <p class="text-sm text-slate-600 max-w-lg mx-auto">
          Data pendaftaran jenjang <strong>{{ submittedResult.jenjang }}</strong> Anda sudah langsung masuk ke sistem Tata Usaha SLA Nusra. Simpan nomor pendaftaran di bawah ini untuk mengecek status verifikasi kapan saja.
        </p>
      </div>

      <!-- Kotak Nomor Pendaftaran -->
      <div class="bg-navy-950 text-white rounded-2xl p-6 max-w-md mx-auto space-y-3">
        <div class="text-xs uppercase tracking-wider text-slate-300 font-semibold">
          Nomor Pendaftaran Anda
        </div>
        <div class="text-3xl sm:text-4xl font-extrabold tracking-widest text-amber-400">
          {{ submittedResult.registration_number }}
        </div>
        <button
          type="button"
          @click="copyRegNumber"
          class="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 px-3.5 py-1.5 rounded-lg transition cursor-pointer"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
          <Copy v-else class="w-3.5 h-3.5" />
          <span>{{ copied ? 'Nomor Tersalin!' : 'Salin Nomor Pendaftaran' }}</span>
        </button>
      </div>

      <div class="flex flex-col sm:flex-row justify-center gap-3 pt-2">
        <RouterLink
          :to="{ path: '/cek-status', query: { nomor: submittedResult.registration_number, tgl: submittedResult.birth_date } }"
          class="inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 text-white font-bold px-6 py-3 rounded-xl transition"
        >
          <Search class="w-4 h-4" />
          <span>Cek Status Pendaftaran</span>
        </RouterLink>
        <a
          :href="buildWhatsAppUrl(`Halo Panitia PPDB SLA Nusra, saya baru saja mendaftar online atas nama ${submittedResult.full_name} (${submittedResult.jenjang}) dengan Nomor Pendaftaran ${submittedResult.registration_number}.`)"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl transition"
        >
          <MessageCircle class="w-4 h-4" />
          <span>Konfirmasi via WhatsApp</span>
        </a>
      </div>
    </div>

    <!-- FORMULIR 3 LANGKAH (Layar 3) -->
    <div v-else class="space-y-6">
      <!-- Header -->
      <div class="text-center space-y-2">
        <span class="text-xs font-bold uppercase tracking-wider text-teal-700">
          PPDB Online SLA Nusra
        </span>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">
          Formulir Pendaftaran Murid Baru
        </h1>
        <p class="text-sm text-slate-600 max-w-xl mx-auto">
          Cukup 3 langkah singkat <strong class="text-navy-900 font-black uppercase tracking-wide">TANPA LOGIN</strong> - isian tersimpan sementara di perangkat jika sinyal lemah, dan langsung tercatat di TU setelah dikirim.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            @click="tutorialOpen = true"
            class="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900 bg-white hover:bg-slate-100 border border-slate-200 px-3.5 py-1.5 rounded-full shadow-2xs transition cursor-pointer"
          >
            <PlayCircle class="w-3.5 h-3.5 text-amber-600" />
            <span>Lihat Panduan &amp; Video Cara Daftar</span>
          </button>
          <div
            v-if="draftSavedAt"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-full"
          >
            <Check class="w-3.5 h-3.5 text-teal-600" />
            <span>Draft tersimpan otomatis ({{ draftSavedAt }})</span>
          </div>
        </div>
      </div>

      <!-- Pengingat jika perangkat ini baru saja mendaftar sebelumnya -->
      <div
        v-if="lastDeviceReg"
        class="bg-sky-50 border border-sky-200 text-sky-950 rounded-2xl p-4 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <div class="font-bold text-navy-900">
            Perangkat ini sebelumnya telah mendaftar atas nama {{ lastDeviceReg.full_name }} ({{ lastDeviceReg.registration_number }})
          </div>
          <p class="text-xs text-slate-600 mt-0.5">
            Tidak perlu mendaftar ulang untuk calon murid yang sama. Jika ingin mendaftarkan adik/calon murid lain, silakan lanjutkan mengisi formulir di bawah.
          </p>
        </div>
        <RouterLink
          :to="{ path: '/cek-status', query: { nomor: lastDeviceReg.registration_number, tgl: lastDeviceReg.birth_date } }"
          class="inline-flex items-center justify-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs px-4 py-2 rounded-xl shrink-0 transition"
        >
          <Search class="w-3.5 h-3.5" />
          <span>Cek Status</span>
        </RouterLink>
      </div>

      <!-- Notifikasi Draf Otomatis -->
      <div
        v-if="draftRestored"
        class="bg-teal-50 border border-teal-200 text-teal-900 rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3"
      >
        <span class="flex items-center gap-2">
          <Wifi class="w-4 h-4 text-teal-700 shrink-0" />
          Isian Anda sebelumnya berhasil dipulihkan otomatis.
        </span>
        <button
          type="button"
          @click="draftRestored = false"
          class="font-bold underline text-teal-800 cursor-pointer"
        >
          Oke
        </button>
      </div>

      <!-- Penanda Kemajuan (Progress Bar 3 Langkah) -->
      <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
        <div class="grid grid-cols-3 gap-2">
          <div
            v-for="s in stepsMeta"
            :key="s.num"
            class="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left"
          >
            <div
              :class="[
                'w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-sm transition shrink-0',
                step > s.num
                  ? 'bg-emerald-600 text-white'
                  : step === s.num
                    ? 'bg-navy-900 text-amber-400 ring-4 ring-navy-900/15'
                    : 'bg-slate-100 text-slate-400',
              ]"
            >
              <Check v-if="step > s.num" class="w-4 h-4" />
              <span v-else>{{ s.num }}</span>
            </div>
            <div class="leading-tight">
              <div class="text-[11px] text-slate-400 font-semibold">Langkah {{ s.num }}</div>
              <div
                :class="[
                  'text-xs sm:text-sm font-bold',
                  step >= s.num ? 'text-navy-900' : 'text-slate-400',
                ]"
              >
                {{ s.title }}
              </div>
            </div>
          </div>
        </div>
        <div class="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            class="h-full bg-gradient-to-r from-navy-900 to-teal-600 transition-all duration-300"
            :style="{ width: `${(step / 3) * 100}%` }"
          ></div>
        </div>
      </div>

      <!-- Card Form -->
      <form
        @submit.prevent="step === 3 ? handleSubmit() : nextStep()"
        class="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <!-- LANGKAH 1: DATA DIRI -->
        <div v-if="step === 1" class="space-y-5">
          <h2 class="text-lg font-extrabold text-navy-900 border-b border-slate-100 pb-3">
            Langkah 1: Pilihan Jenjang & Data Diri Calon Murid
          </h2>

          <!-- Pilihan Jenjang -->
          <div>
            <label class="block text-sm font-bold text-slate-700 mb-2">
              Jenjang Pendidikan yang Dituju *
            </label>
            <div class="grid grid-cols-3 gap-3">
              <button
                v-for="lvl in ['SMP', 'SMA', 'SMK']"
                :key="lvl"
                type="button"
                @click="form.jenjang = lvl"
                :class="[
                  'py-3 rounded-xl font-extrabold text-sm border-2 transition cursor-pointer',
                  form.jenjang === lvl
                    ? 'border-navy-900 bg-navy-900 text-amber-400 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                ]"
              >
                {{ lvl }}
              </button>
            </div>
          </div>

          <!-- Jurusan Khusus SMK -->
          <div v-if="form.jenjang === 'SMK'">
            <label class="block text-sm font-bold text-slate-700 mb-1.5">
              Pilih Program Keahlian (Jurusan SMK) *
            </label>
            <select
              v-model="form.jurusan"
              class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none bg-white"
            >
              <option v-for="m in SMK_MAJORS" :key="m" :value="m">{{ m }}</option>
            </select>
            <p v-if="errors.jurusan" class="text-xs text-rose-600 mt-1">{{ errors.jurusan }}</p>
          </div>

          <!-- Status Tinggal -->
          <div>
            <label class="block text-sm font-bold text-slate-700 mb-1">
              Rencana Tempat Tinggal Siswa *
            </label>
            <p class="text-xs text-slate-500 mb-2">
              SLA Nusra adalah sekolah berasrama. Opsi pulang-pergi khusus bagi siswa berdomisili di sekitar Noelbaki atas persetujuan sekolah.
            </p>
            <div class="grid grid-cols-2 gap-3">
              <button
                v-for="opt in ['Asrama', 'Non-Asrama (Pulang-Pergi)']"
                :key="opt"
                type="button"
                @click="form.boarding_option = opt"
                :class="[
                  'py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer',
                  form.boarding_option === opt
                    ? 'border-teal-600 bg-teal-50 text-teal-900'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                ]"
              >
                {{ opt }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-bold text-slate-700 mb-1.5">
              Nama Lengkap Calon Murid (sesuai Akta/Ijazah) *
            </label>
            <input
              v-model="form.full_name"
              @input="delete errors.full_name"
              type="text"
              placeholder="Contoh: Yohanes Aprilius Benu"
              :class="[
                'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                errors.full_name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
              ]"
            />
            <p v-if="errors.full_name" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.full_name }}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">
                Tempat Lahir *
              </label>
              <input
                v-model="form.birth_place"
                @input="delete errors.birth_place"
                type="text"
                placeholder="Contoh: Kupang"
                :class="[
                  'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                  errors.birth_place ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
                ]"
              />
              <p v-if="errors.birth_place" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.birth_place }}</p>
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">
                Tanggal Lahir *
              </label>
              <input
                v-model="form.birth_date"
                @input="delete errors.birth_date"
                type="date"
                :min="minBirthDate"
                :max="maxBirthDate"
                :class="[
                  'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                  errors.birth_date ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
                ]"
              />
              <p v-if="errors.birth_date" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.birth_date }}</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">
                Jenis Kelamin *
              </label>
              <select
                v-model="form.gender"
                class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none bg-white"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">
                Asal Sekolah Sebelumnya *
              </label>
              <input
                v-model="form.origin_school"
                @input="delete errors.origin_school"
                type="text"
                placeholder="Contoh: SMPN 1 Kupang Tengah"
                :class="[
                  'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                  errors.origin_school ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
                ]"
              />
              <p v-if="errors.origin_school" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.origin_school }}</p>
            </div>
          </div>
        </div>

        <!-- LANGKAH 2: DATA ORANG TUA / WALI -->
        <div v-if="step === 2" class="space-y-5">
          <h2 class="text-lg font-extrabold text-navy-900 border-b border-slate-100 pb-3">
            Langkah 2: Data Orang Tua / Wali
          </h2>

          <div>
            <label class="block text-sm font-bold text-slate-700 mb-1.5">
              Nama Orang Tua / Wali *
            </label>
            <input
              v-model="form.parent_name"
              @input="delete errors.parent_name"
              type="text"
              placeholder="Contoh: Bapak Petrus Benu"
              :class="[
                'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                errors.parent_name ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
              ]"
            />
            <p v-if="errors.parent_name" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.parent_name }}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">
                Nomor HP / WhatsApp Aktif *
              </label>
              <input
                :value="form.parent_phone"
                @input="onPhoneInput"
                type="tel"
                inputmode="numeric"
                maxlength="15"
                placeholder="Contoh: 081234567890"
                :class="[
                  'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                  errors.parent_phone ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
                ]"
              />
              <p v-if="errors.parent_phone" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.parent_phone }}</p>
              <p v-else class="text-[11px] text-slate-400 mt-1">Hanya angka, awali 08 atau 628 (10-15 digit).</p>
            </div>
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">
                Pekerjaan Orang Tua / Wali *
              </label>
              <input
                v-model="form.parent_job"
                @input="delete errors.parent_job"
                type="text"
                placeholder="Contoh: Wiraswasta / Petani / PNS"
                :class="[
                  'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                  errors.parent_job ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
                ]"
              />
              <p v-if="errors.parent_job" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.parent_job }}</p>
            </div>
          </div>

          <div>
            <label class="block text-sm font-bold text-slate-700 mb-1.5">
              Alamat Tempat Tinggal Lengkap *
            </label>
            <textarea
              v-model="form.address"
              @input="delete errors.address"
              rows="3"
              placeholder="Desa/Kelurahan, Kecamatan, Kabupaten/Kota, Provinsi"
              :class="[
                'w-full rounded-xl border px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none',
                errors.address ? 'border-rose-400 bg-rose-50/40' : 'border-slate-300',
              ]"
            ></textarea>
            <p v-if="errors.address" class="text-xs text-rose-600 mt-1 font-medium">{{ errors.address }}</p>
          </div>
        </div>

        <!-- LANGKAH 3: UNGGAH DOKUMEN & KONFIRMASI -->
        <div v-if="step === 3" class="space-y-5">
          <div class="border-b border-slate-100 pb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 class="text-lg font-extrabold text-navy-900">
                Langkah 3: Unggah 4 Berkas Wajib &amp; Kirim Pendaftaran
              </h2>
              <p class="text-xs text-slate-500 mt-1">
                Seluruh 4 berkas wajib diunggah agar data lengkap. Foto otomatis dikompres agar ringan dan cepat terkirim.
              </p>
            </div>
            <span
              :class="[
                'text-xs font-extrabold px-3 py-1 rounded-full shrink-0',
                uploadedDocsCount === 4
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800',
              ]"
            >
              Terunggah: {{ uploadedDocsCount }} / 4 Wajib
            </span>
          </div>

          <div class="space-y-3">
            <div
              v-for="doc in docFields"
              :key="doc.key"
              class="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-2"
            >
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="text-sm font-bold text-navy-900">
                    {{ doc.label }}
                    <span class="text-rose-600">*</span>
                  </div>
                  <div class="text-xs text-slate-500">{{ doc.hint }}</div>
                </div>
                <span
                  v-if="form.documents[doc.key].uploaded"
                  class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0"
                >
                  Siap ({{ form.documents[doc.key].sizeKb }} KB)
                </span>
              </div>

              <div v-if="form.documents[doc.key].uploaded" class="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs">
                <div class="flex items-center gap-2 min-w-0">
                  <img
                    v-if="form.documents[doc.key].preview"
                    :src="form.documents[doc.key].preview"
                    alt="Pratinjau dokumen"
                    class="w-10 h-10 rounded object-cover border border-slate-200 shrink-0"
                  />
                  <div class="truncate">
                    <div class="font-bold text-slate-800 truncate">{{ form.documents[doc.key].name }}</div>
                    <div v-if="form.documents[doc.key].originalSizeKb" class="text-[11px] text-teal-700">
                      Dikompres dari {{ form.documents[doc.key].originalSizeKb }} KB → {{ form.documents[doc.key].sizeKb }} KB
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  @click="removeFile(doc.key)"
                  class="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer"
                  title="Hapus file"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>

              <div v-else>
                <label
                  class="inline-flex items-center gap-2 text-xs font-bold bg-white hover:bg-slate-100 text-navy-900 border border-slate-300 px-3.5 py-2 rounded-xl cursor-pointer transition"
                >
                  <FileUp class="w-4 h-4 text-teal-700" />
                  <span>
                    {{ compressingField === doc.key ? 'Mengompres gambar...' : 'Pilih Foto / PDF' }}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    class="hidden"
                    @change="handleFileChange(doc.key, $event)"
                  />
                </label>
              </div>

              <p v-if="errors[doc.key]" class="text-xs text-rose-600">{{ errors[doc.key] }}</p>
            </div>
          </div>

          <!-- Ringkasan Data -->
          <div class="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs sm:text-sm space-y-1.5">
            <div class="font-bold text-navy-900 mb-2">Ringkasan Data Pendaftar:</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-slate-700">
              <div><span class="text-slate-500">Jenjang:</span> <strong>{{ form.jenjang }}</strong> {{ form.jenjang === 'SMK' ? `(${form.jurusan})` : '' }}</div>
              <div><span class="text-slate-500">Status:</span> <strong>{{ form.boarding_option }}</strong></div>
              <div><span class="text-slate-500">Nama:</span> <strong>{{ form.full_name }}</strong></div>
              <div><span class="text-slate-500">Asal Sekolah:</span> <strong>{{ form.origin_school }}</strong></div>
              <div><span class="text-slate-500">Orang Tua:</span> <strong>{{ form.parent_name }}</strong></div>
              <div><span class="text-slate-500">No. WA/HP:</span> <strong>{{ form.parent_phone }}</strong></div>
            </div>
          </div>

          <!-- Peringatan ramah jika terdeteksi pendaftaran ganda -->
          <div
            v-if="duplicateInfo"
            class="bg-amber-50 border-2 border-amber-300 text-amber-950 rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <div class="flex items-start gap-2.5">
              <AlertCircle class="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div class="text-sm space-y-1">
                <div class="font-extrabold text-navy-900">
                  Calon Murid Ini Sudah Terdaftar Sebelumnya!
                </div>
                <p class="text-xs sm:text-sm leading-relaxed">
                  Data atas nama <strong>{{ duplicateInfo.full_name }}</strong> ({{ duplicateInfo.jenjang }}) sudah tercatat dengan Nomor Pendaftaran
                  <strong class="text-navy-900">{{ duplicateInfo.registration_number }}</strong>
                  (Status: <strong>{{ duplicateInfo.status }}</strong>). Anda tidak perlu mendaftar ulang.
                </p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2 pl-7">
              <RouterLink
                :to="{ path: '/cek-status', query: { nomor: duplicateInfo.registration_number } }"
                class="inline-flex items-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition"
              >
                <Search class="w-3.5 h-3.5" />
                <span>Cek Status {{ duplicateInfo.registration_number }}</span>
              </RouterLink>
            </div>
          </div>

          <div
            v-if="errors.submit"
            class="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-sm flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ errors.submit }}</span>
          </div>
        </div>

        <!-- Tombol Navigasi Langkah (Responsif Penuh di HP) -->
        <div class="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <button
            v-if="step > 1"
            type="button"
            @click="prevStep"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 transition cursor-pointer"
          >
            <ArrowLeft class="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>
          <div v-else class="hidden sm:block"></div>

          <button
            v-if="step < 3"
            type="submit"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-sm transition cursor-pointer"
          >
            <span>Lanjut ke Langkah {{ step + 1 }}</span>
            <ArrowRight class="w-4 h-4" />
          </button>

          <button
            v-else
            type="submit"
            :disabled="submitting"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-extrabold text-sm px-7 py-3 rounded-xl shadow-md transition cursor-pointer"
          >
            <CheckCircle2 class="w-4 h-4" />
            <span>{{ submitting ? 'Menyimpan...' : 'Kirim Pendaftaran Sekarang' }}</span>
          </button>
        </div>
      </form>
    </div>

    <TutorialModal
      :open="tutorialOpen"
      :hide-register-cta="true"
      @close="tutorialOpen = false"
    />
  </div>
</template>
