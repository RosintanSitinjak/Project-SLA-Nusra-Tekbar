<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  Search,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  FileUp,
  ArrowRight,
  Calendar,
} from 'lucide-vue-next'
import {
  checkRegistrationStatus,
  resubmitApplicantDocuments,
} from '../services/dataService'
import { compressImageFile } from '../services/imageCompressor'
import { buildWhatsAppUrl } from '../config/school'
import StatusBadge from '../components/StatusBadge.vue'

const route = useRoute()
const queryNumber = ref('')
const queryBirthDate = ref('')
const loading = ref(false)
const searched = ref(false)
const result = ref(null)
const errorMsg = ref('')

// State untuk perbaikan dokumen bila status = Perlu Perbaikan
const uploadingFix = ref(false)
const fixSuccess = ref(false)

function formatDate(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function handleSearch() {
  const code = queryNumber.value.trim()
  const birth = queryBirthDate.value.trim()
  if (!code) {
    errorMsg.value = 'Masukkan nomor pendaftaran terlebih dahulu.'
    return
  }
  if (!birth) {
    errorMsg.value = 'Masukkan tanggal lahir calon murid untuk verifikasi keamanan.'
    return
  }

  queryNumber.value = code.toUpperCase()
  errorMsg.value = ''
  fixSuccess.value = false
  loading.value = true
  searched.value = true
  try {
    result.value = await checkRegistrationStatus(queryNumber.value, birth)
  } catch (err) {
    errorMsg.value = err.message || 'Gagal memeriksa status pendaftaran.'
    result.value = null
  } finally {
    loading.value = false
  }
}

async function handleFixUpload(event) {
  const file = event.target.files?.[0]
  if (!file || !result.value) return
  uploadingFix.value = true
  try {
    const compressed = await compressImageFile(file, { maxWidth: 960, quality: 0.7 })
    const targetKey = result.value.missing_docs?.[0] || 'rapor'
    await resubmitApplicantDocuments(result.value.registration_number, {
      [targetKey]: {
        name: compressed.name,
        sizeKb: compressed.sizeKb,
        uploaded: true,
        preview: compressed.preview,
      },
    })
    fixSuccess.value = true
    result.value = await checkRegistrationStatus(
      result.value.registration_number,
      queryBirthDate.value
    )
  } catch (err) {
    errorMsg.value = err.message || 'Gagal mengunggah dokumen perbaikan.'
  } finally {
    uploadingFix.value = false
  }
}

onMounted(() => {
  if (route.query.nomor) {
    queryNumber.value = route.query.nomor.toString().toUpperCase()
  }
  if (route.query.tgl) {
    queryBirthDate.value = route.query.tgl.toString()
  }
  if (queryNumber.value && queryBirthDate.value) {
    handleSearch()
  }
})
</script>

<template>
  <div class="w-full max-w-3xl mx-auto px-3.5 sm:px-6 py-6 sm:py-12 space-y-6 sm:space-y-8">
    <!-- Header -->
    <div class="text-center space-y-2">
      <span class="text-xs font-extrabold uppercase tracking-wider text-teal-700">
        Pantau Real-Time • <strong class="text-navy-900 text-[13px]">TANPA LOGIN</strong>
      </span>
      <h1 class="text-2xl sm:text-4xl font-extrabold text-navy-900">
        Cek Status Pendaftaran
      </h1>
      <p class="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
        Masukkan <strong>Nomor Pendaftaran</strong> beserta <strong>Tanggal Lahir Calon Murid</strong> untuk melihat status verifikasi berkas dari staf Tata Usaha SLA Nusra.
      </p>
    </div>

    <!-- Form Pencarian 2 Kunci (Nomor Pendaftaran + Tanggal Lahir) -->
    <div class="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-7 space-y-4">
      <form @submit.prevent="handleSearch" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div class="min-w-0">
            <label for="reg-number" class="block text-xs font-bold text-slate-700 mb-1.5">
              Nomor Pendaftaran *
            </label>
            <div class="relative">
              <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reg-number"
                v-model="queryNumber"
                type="text"
                placeholder="Contoh: SLAN-2026-0001"
                class="w-full min-w-0 pl-10 pr-3 py-3 rounded-xl border border-slate-300 text-sm sm:text-base font-bold uppercase tracking-wider focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none"
              />
            </div>
          </div>

          <div class="min-w-0">
            <label for="birth-date" class="block text-xs font-bold text-slate-700 mb-1.5">
              Tanggal Lahir Calon Murid *
            </label>
            <div class="relative">
              <Calendar class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="birth-date"
                v-model="queryBirthDate"
                type="date"
                class="w-full min-w-0 pl-10 pr-3 py-3 rounded-xl border border-slate-300 text-sm sm:text-base font-semibold focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-bold text-sm sm:text-base py-3.5 rounded-xl transition cursor-pointer"
        >
          {{ loading ? 'Memeriksa Data...' : 'Cek Status Pendaftaran' }}
        </button>
      </form>

      <p v-if="errorMsg" class="text-xs sm:text-sm text-rose-600 font-semibold">
        {{ errorMsg }}
      </p>

      <!-- Catatan Privasi & Keamanan 2 Kunci -->
      <div class="flex items-start gap-2.5 text-xs text-slate-500 bg-slate-50 rounded-xl px-3.5 py-3 border border-slate-100">
        <ShieldCheck class="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
        <span>
          Demi privasi calon murid, pengecekan memerlukan kecocokan <strong>Nomor Pendaftaran dan Tanggal Lahir</strong>, serta hanya menampilkan status verifikasi tanpa membuka nomor HP, alamat, atau berkas pribadi.
        </span>
      </div>
    </div>

    <!-- Hasil Pencarian: TIDAK COCOK / TIDAK DITEMUKAN -->
    <div
      v-if="searched && !loading && !result && !errorMsg"
      class="bg-white rounded-3xl border border-amber-200 p-8 text-center space-y-3"
    >
      <div class="w-12 h-12 rounded-full bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
        <AlertTriangle class="w-6 h-6" />
      </div>
      <h2 class="text-lg font-extrabold text-navy-900">Data Pendaftaran Tidak Ditemukan</h2>
      <p class="text-sm text-slate-600 max-w-md mx-auto">
        Pastikan <strong>Nomor Pendaftaran</strong> dan <strong>Tanggal Lahir Calon Murid</strong> sudah sesuai dengan data saat mendaftar, atau hubungi staf TU via WhatsApp jika Anda lupa nomor pendaftaran.
      </p>
      <div class="pt-2 flex flex-wrap justify-center gap-3">
        <RouterLink
          to="/daftar"
          class="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 underline"
        >
          <span>Belum mendaftar? Daftar di sini</span>
          <ArrowRight class="w-4 h-4" />
        </RouterLink>
      </div>
    </div>

    <!-- Hasil Pencarian: DITEMUKAN -->
    <div
      v-if="result"
      class="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden"
    >
      <!-- Header Status -->
      <div class="bg-navy-900 text-white p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-300 font-semibold uppercase tracking-wider">
            Nomor Pendaftaran
          </div>
          <div class="text-xl sm:text-2xl font-extrabold tracking-wider text-amber-400 mt-0.5 break-all">
            {{ result.registration_number }}
          </div>
        </div>
        <div class="self-start sm:self-auto shrink-0">
          <StatusBadge :status="result.status" />
        </div>
      </div>

      <div class="p-4 sm:p-8 space-y-5 sm:space-y-6">
        <!-- Info Ringkas (Aman Privasi) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-100 text-sm">
          <div>
            <div class="text-xs text-slate-500">Nama Calon Murid</div>
            <div class="font-extrabold text-navy-900">{{ result.full_name }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-500">Jenjang & Program</div>
            <div class="font-bold text-slate-800">
              {{ result.jenjang }} - {{ result.jurusan || 'Reguler' }}
            </div>
          </div>
          <div>
            <div class="text-xs text-slate-500">Pilihan Tinggal</div>
            <div class="font-semibold text-slate-700">{{ result.boarding_option || 'Asrama' }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-500">Waktu Mendaftar</div>
            <div class="font-semibold text-slate-700">{{ formatDate(result.created_at) }}</div>
          </div>
        </div>

        <!-- Keterangan Status Bahasa Sederhana -->
        <div
          :class="[
            'rounded-2xl p-5 border space-y-2',
            result.status === 'Terverifikasi'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : result.status === 'Perlu Perbaikan'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : 'bg-amber-50 border-amber-200 text-amber-950',
          ]"
        >
          <div class="font-extrabold text-base flex items-center gap-2">
            <CheckCircle2 v-if="result.status === 'Terverifikasi'" class="w-5 h-5 text-emerald-700" />
            <AlertTriangle v-else-if="result.status === 'Perlu Perbaikan'" class="w-5 h-5 text-rose-700" />
            <Clock v-else class="w-5 h-5 text-amber-700" />
            <span>
              {{
                result.status === 'Terverifikasi'
                  ? 'Selamat! Data & Berkas Anda Sudah Terverifikasi'
                  : result.status === 'Perlu Perbaikan'
                    ? 'Berkas Perlu Dilengkapi / Diperbaiki'
                    : 'Data Pendaftaran Sudah Diterima Sistem'
              }}
            </span>
          </div>
          <p class="text-sm leading-relaxed">
            <strong>Catatan Staf TU:</strong> {{ result.admin_note }}
          </p>
        </div>

        <!-- Notifikasi sukses unggah perbaikan -->
        <div
          v-if="fixSuccess"
          class="bg-teal-50 border border-teal-200 text-teal-900 rounded-xl p-4 text-sm font-semibold flex items-center gap-2"
        >
          <CheckCircle2 class="w-5 h-5 text-teal-700 shrink-0" />
          <span>Dokumen perbaikan berhasil dikirim! Status kembali ke "Data Diterima" untuk diperiksa ulang staf TU.</span>
        </div>

        <!-- Tombol Unggah Ulang jika status = Perlu Perbaikan -->
        <div
          v-if="result.status === 'Perlu Perbaikan'"
          class="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <h3 class="font-extrabold text-sm text-navy-900">
            Lengkapi Dokumen yang Diminta di Sini:
          </h3>
          <p class="text-xs text-slate-600">
            Pilih foto dokumen yang diminta pada catatan TU di atas. Foto otomatis dikompres agar ringan diunggah.
          </p>
          <label
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm px-5 py-3 sm:py-2.5 rounded-xl cursor-pointer transition"
          >
            <FileUp class="w-4 h-4" />
            <span>{{ uploadingFix ? 'Mengunggah...' : 'Unggah Dokumen Perbaikan' }}</span>
            <input
              type="file"
              accept="image/*,.pdf"
              class="hidden"
              @change="handleFixUpload"
            />
          </label>
        </div>

        <!-- Garis Waktu Sederhana (Responsif Rapi di HP maupun Desktop) -->
        <div class="pt-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Tahapan Proses Pendaftaran
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <!-- Tahap 1 -->
            <div class="px-3.5 py-3 sm:p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex sm:flex-col items-center justify-between sm:justify-center gap-2 sm:text-center">
              <div class="flex sm:flex-col items-center gap-2.5 sm:gap-1.5 min-w-0">
                <span class="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span class="leading-tight">Data Diterima</span>
              </div>
              <span class="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-extrabold text-emerald-700 bg-white/90 px-2.5 py-1 rounded-full">
                <span>Selesai</span>
                <span>✓</span>
              </span>
            </div>

            <!-- Tahap 2 -->
            <div
              :class="[
                'px-3.5 py-3 sm:p-3.5 rounded-xl border font-bold flex sm:flex-col items-center justify-between sm:justify-center gap-2 sm:text-center',
                result.status === 'Terverifikasi'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : result.status === 'Perlu Perbaikan'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900',
              ]"
            >
              <div class="flex sm:flex-col items-center gap-2.5 sm:gap-1.5 min-w-0">
                <span
                  :class="[
                    'w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0',
                    result.status === 'Terverifikasi'
                      ? 'bg-emerald-600 text-white'
                      : result.status === 'Perlu Perbaikan'
                        ? 'bg-rose-600 text-white'
                        : 'bg-amber-500 text-slate-950',
                  ]"
                >
                  2
                </span>
                <span class="leading-tight">Pemeriksaan TU</span>
              </div>
              <span class="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-extrabold bg-white/90 px-2.5 py-1 rounded-full">
                {{
                  result.status === 'Terverifikasi'
                    ? 'Selesai ✓'
                    : result.status === 'Perlu Perbaikan'
                      ? 'Perlu Perbaikan'
                      : 'Diproses'
                }}
              </span>
            </div>

            <!-- Tahap 3 -->
            <div
              :class="[
                'px-3.5 py-3 sm:p-3.5 rounded-xl border font-bold flex sm:flex-col items-center justify-between sm:justify-center gap-2 sm:text-center',
                result.status === 'Terverifikasi'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-200 text-slate-500',
              ]"
            >
              <div class="flex sm:flex-col items-center gap-2.5 sm:gap-1.5 min-w-0">
                <span
                  :class="[
                    'w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0',
                    result.status === 'Terverifikasi'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500',
                  ]"
                >
                  3
                </span>
                <span class="leading-tight">Terverifikasi</span>
              </div>
              <span class="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] font-extrabold bg-white/90 px-2.5 py-1 rounded-full">
                {{ result.status === 'Terverifikasi' ? 'Selesai ✓' : 'Menunggu' }}
              </span>
            </div>
          </div>
        </div>

        <!-- Bantuan WhatsApp -->
        <div class="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span class="text-xs text-slate-500 text-center sm:text-left">
            Ada pertanyaan tentang status pendaftaran ini?
          </span>
          <a
            :href="buildWhatsAppUrl(`Halo Staf TU SLA Nusra, saya ingin menanyakan status pendaftaran nomor ${result.registration_number} atas nama ${result.full_name}.`)"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-5 py-3 sm:py-2.5 rounded-xl transition"
          >
            <MessageCircle class="w-4 h-4" />
            <span>Tanya TU via WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>
