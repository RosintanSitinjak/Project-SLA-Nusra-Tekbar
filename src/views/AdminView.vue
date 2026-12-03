<script setup>
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { useRouter } from 'vue-router'
import {
  ShieldCheck,
  LogOut,
  Users,
  Newspaper,
  Images,
  Award,
  Building2,
  Save,
  Search,
  CheckCircle2,
  Download,
  Plus,
  Pencil,
  Trash2,
  Eye,
  X,
  FileUp,
  RotateCcw,
  Lock,
  ExternalLink,
  Sparkles,
} from 'lucide-vue-next'
import {
  getCurrentAdminSession,
  signOutAdmin,
  fetchAllApplicants,
  updateApplicantVerification,
  fetchPosts,
  createPost,
  updatePost,
  deletePost,
  fetchGallery,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
  fetchLevelExtras,
  saveLevelExtras,
  DEFAULT_SITE_PROFILE,
  fetchSiteProfile,
  saveSiteProfile,
  getAppMode,
  resetDemoData,
} from '../services/dataService'
import { compressImageFile } from '../services/imageCompressor'
import StatusBadge from '../components/StatusBadge.vue'

const router = useRouter()
const siteProfile = inject('siteProfile', null)
const refreshSiteProfile = inject('refreshSiteProfile', null)
const mode = getAppMode()
const session = ref(null)

// Tab aktif khusus Tim Publikasi ('berita' | 'galeri' | 'ekskul' | 'profil')
const pubTab = ref('berita')

// State TU
const applicants = ref([])
const tahunAjaranFilter = ref('Semua')
const statusFilter = ref('Semua')
const jenjangFilter = ref('Semua')
const searchQuery = ref('')
const selectedApplicant = ref(null)
const previewDoc = ref(null)
const verifyStatus = ref('Terverifikasi')
const verifyNote = ref('')
const savingVerify = ref(false)
const toastMessage = ref('')

// State Tim Publikasi — 1. Berita & Prestasi (Tambah, Edit, Hapus)
const posts = ref([])
const editingPostId = ref(null)
const postForm = reactive({
  title: '',
  category: 'Berita',
  jenjang: 'Umum',
  summary: '',
  content: '',
  image_url: '',
  theme: 'navy',
})
const publishing = ref(false)
const uploadingPhoto = ref(false)

// State Tim Publikasi — 2. Galeri Kampus (Tambah, Edit, Hapus)
const gallery = ref([])
const editingGalleryId = ref(null)
const galleryForm = reactive({
  title: '',
  tag: 'Kegiatan',
  image: '',
})
const savingGallery = ref(false)
const uploadingGalleryPhoto = ref(false)

// State Tim Publikasi — 3. Ekstrakurikuler & Prestasi Jenjang (SMP/SMA/SMK)
const levelExtras = ref({
  smp: { extracurriculars: [], achievements: [] },
  sma: { extracurriculars: [], achievements: [] },
  smk: { extracurriculars: [], achievements: [] },
})
const selectedLevelKey = ref('smk')
const newEkskul = ref('')
const newAchievement = ref('')

// State Tim Publikasi - 4. Profil & Info Sekolah (Halaman Tentang, Statistik, Kontak)
const siteProfileForm = ref(JSON.parse(JSON.stringify(DEFAULT_SITE_PROFILE)))
const savingSiteProfile = ref(false)
const uploadingCampusPhotoIdx = ref(null)
const newFacility = ref('')
const newScholarshipTitle = ref('')
const newScholarshipDesc = ref('')

function showToast(msg) {
  toastMessage.value = msg
  setTimeout(() => {
    if (toastMessage.value === msg) toastMessage.value = ''
  }, 3500)
}

const academicYearOptions = computed(() => {
  const set = new Set()
  if (siteProfile?.value?.academicYear) {
    set.add(siteProfile.value.academicYear)
  } else {
    set.add(DEFAULT_SITE_PROFILE.academicYear)
  }
  for (const app of applicants.value) {
    if (app.academic_year) set.add(app.academic_year)
  }
  return Array.from(set).sort((a, b) => String(b).localeCompare(String(a)))
})

const applicantsByYear = computed(() => {
  if (tahunAjaranFilter.value === 'Semua') return applicants.value
  return applicants.value.filter((a) => a.academic_year === tahunAjaranFilter.value)
})

const stats = computed(() => ({
  total: applicantsByYear.value.length,
  pending: applicantsByYear.value.filter((a) => a.status === 'Data Diterima').length,
  revision: applicantsByYear.value.filter((a) => a.status === 'Perlu Perbaikan').length,
  verified: applicantsByYear.value.filter((a) => a.status === 'Terverifikasi').length,
}))

const filteredApplicants = computed(() => {
  return applicantsByYear.value
    .filter((a) => {
      const matchStatus = statusFilter.value === 'Semua' || a.status === statusFilter.value
      const matchJenjang = jenjangFilter.value === 'Semua' || a.jenjang === jenjangFilter.value
      const q = searchQuery.value.trim().toLowerCase()
      const matchQ =
        !q ||
        a.full_name.toLowerCase().includes(q) ||
        a.registration_number.toLowerCase().includes(q) ||
        a.origin_school.toLowerCase().includes(q)
      return matchStatus && matchJenjang && matchQ
    })
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
})

const currentHeaderInfo = computed(() => {
  if (session.value?.role === 'tu') {
    return {
      title: 'Beranda Admin - Verifikasi PPDB',
      subtitle: 'Periksa kelengkapan berkas pendaftar dan perbarui status verifikasi.',
    }
  }
  if (pubTab.value === 'galeri') {
    return {
      title: 'Beranda Admin - Galeri Kampus',
      subtitle: 'Kelola foto kegiatan dan unit sekolah yang tampil di halaman Beranda.',
    }
  }
  if (pubTab.value === 'ekskul') {
    return {
      title: 'Beranda Admin - Ekstrakurikuler & Prestasi Jenjang',
      subtitle: 'Perbarui daftar ekstrakurikuler dan sorotan prestasi untuk SMP, SMA, dan SMK.',
    }
  }
  if (pubTab.value === 'profil') {
    return {
      title: 'Beranda Admin - Profil & Info Sekolah',
      subtitle: 'Perbarui tahun ajaran PPDB, statistik siswa, kontak resmi, pimpinan, foto fasilitas, dan beasiswa.',
    }
  }
  return {
    title: 'Beranda Admin - Kelola Berita & Prestasi',
    subtitle: 'Tulis, ubah, atau hapus berita dan foto kegiatan yang tampil di halaman publik.',
  }
})

async function loadRoleData() {
  if (!session.value) return
  if (session.value.role === 'tu') {
    applicants.value = await fetchAllApplicants()
  } else if (session.value.role === 'publikasi') {
    const [loadedPosts, loadedGallery, loadedExtras, loadedProfile] = await Promise.all([
      fetchPosts(),
      fetchGallery(),
      fetchLevelExtras(),
      fetchSiteProfile(),
    ])
    posts.value = loadedPosts
    gallery.value = loadedGallery
    levelExtras.value = loadedExtras
    siteProfileForm.value = JSON.parse(JSON.stringify(loadedProfile))
  }
}

async function handleLogout() {
  await signOutAdmin()
  session.value = null
  router.replace('/admin/login')
}

// ---------- Aksi Staf TU ----------
function openApplicantDetail(app) {
  selectedApplicant.value = app
  verifyStatus.value = app.status
  verifyNote.value = app.admin_note || ''
}

async function saveVerification() {
  if (!selectedApplicant.value) return
  savingVerify.value = true
  try {
    await updateApplicantVerification(
      selectedApplicant.value.id,
      verifyStatus.value,
      verifyNote.value.trim() ||
        (verifyStatus.value === 'Terverifikasi'
          ? 'Seluruh berkas lengkap dan terverifikasi oleh Staf TU.'
          : 'Mohon melengkapi berkas yang diminta.')
    )
    applicants.value = await fetchAllApplicants()
    selectedApplicant.value = null
    showToast('Status verifikasi pendaftar berhasil diperbarui!')
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan verifikasi.')
  } finally {
    savingVerify.value = false
  }
}

function exportCsv() {
  const headers = [
    'No Pendaftaran',
    'Waktu Daftar',
    'Tahun Ajaran',
    'Jenjang',
    'Jurusan',
    'Asrama',
    'Nama Lengkap',
    'Asal Sekolah',
    'Nama Orang Tua',
    'Pekerjaan Orang Tua',
    'No HP/WA',
    'Status',
  ]
  const rows = filteredApplicants.value.map((a) => [
    a.registration_number,
    formatDateTime(a.created_at),
    a.academic_year || DEFAULT_SITE_PROFILE.academicYear,
    a.jenjang,
    a.jurusan,
    a.boarding_option,
    a.full_name,
    a.origin_school,
    a.parent_name,
    a.parent_job || '-',
    a.parent_phone,
    a.status,
  ])
  const csvContent = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `rekap-pendaftar-slanusra-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

// ---------- Aksi Tim Publikasi: Berita (Tambah, Edit, Hapus) ----------
function resetPostForm() {
  editingPostId.value = null
  postForm.title = ''
  postForm.category = 'Berita'
  postForm.jenjang = 'Umum'
  postForm.summary = ''
  postForm.content = ''
  postForm.image_url = ''
  postForm.theme = 'navy'
}

function startEditPost(post) {
  editingPostId.value = post.id
  postForm.title = post.title
  postForm.category = post.category || 'Berita'
  postForm.jenjang = post.jenjang || 'Umum'
  postForm.summary = post.summary || ''
  postForm.content = post.content || ''
  postForm.image_url = post.image_url || ''
  postForm.theme = post.theme || 'navy'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function handlePostPhoto(event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploadingPhoto.value = true
  try {
    const compressed = await compressImageFile(file, { maxWidth: 1000, quality: 0.72 })
    postForm.image_url = compressed.preview
    showToast(`Foto dikompres (${compressed.originalSizeKb} KB → ${compressed.sizeKb} KB).`)
  } catch (err) {
    showToast(err.message || 'Gagal memproses foto.')
  } finally {
    uploadingPhoto.value = false
  }
}

async function handleSavePost() {
  if (!postForm.title.trim() || !postForm.summary.trim() || !postForm.content.trim()) {
    showToast('Lengkapi judul, ringkasan, dan isi berita terlebih dahulu.')
    return
  }
  publishing.value = true
  try {
    if (editingPostId.value) {
      await updatePost(editingPostId.value, { ...postForm })
      showToast('Perubahan berita berhasil disimpan dan diperbarui di Beranda!')
    } else {
      await createPost({
        ...postForm,
        author_name: session.value?.name || 'Tim Publikasi SLA Nusra',
      })
      showToast('Berita berhasil diterbitkan dan langsung tampil di Beranda!')
    }
    resetPostForm()
    posts.value = await fetchPosts()
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan berita.')
  } finally {
    publishing.value = false
  }
}

async function handleDeletePost(id) {
  if (editingPostId.value === id) resetPostForm()
  await deletePost(id)
  posts.value = await fetchPosts()
  showToast('Berita berhasil dihapus.')
}

// ---------- Aksi Tim Publikasi: Galeri Kampus ----------
function resetGalleryForm() {
  editingGalleryId.value = null
  galleryForm.title = ''
  galleryForm.tag = 'Kegiatan'
  galleryForm.image = ''
}

function startEditGallery(item) {
  editingGalleryId.value = item.id
  galleryForm.title = item.title
  galleryForm.tag = item.tag
  galleryForm.image = item.image
}

async function handleGalleryPhoto(event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploadingGalleryPhoto.value = true
  try {
    const compressed = await compressImageFile(file, { maxWidth: 900, quality: 0.72 })
    galleryForm.image = compressed.preview
    showToast(`Foto galeri dikompres (${compressed.originalSizeKb} KB → ${compressed.sizeKb} KB).`)
  } catch (err) {
    showToast(err.message || 'Gagal memproses foto galeri.')
  } finally {
    uploadingGalleryPhoto.value = false
  }
}

async function handleSaveGallery() {
  if (!galleryForm.title.trim()) {
    showToast('Masukkan judul/keterangan foto galeri terlebih dahulu.')
    return
  }
  if (!galleryForm.image) {
    showToast('Pilih foto untuk galeri terlebih dahulu.')
    return
  }
  savingGallery.value = true
  try {
    if (editingGalleryId.value) {
      await updateGalleryItem(editingGalleryId.value, { ...galleryForm })
      showToast('Foto galeri berhasil diperbarui!')
    } else {
      await createGalleryItem({ ...galleryForm })
      showToast('Foto baru berhasil ditambahkan ke Galeri Beranda!')
    }
    resetGalleryForm()
    gallery.value = await fetchGallery()
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan foto galeri.')
  } finally {
    savingGallery.value = false
  }
}

async function handleDeleteGallery(id) {
  if (editingGalleryId.value === id) resetGalleryForm()
  await deleteGalleryItem(id)
  gallery.value = await fetchGallery()
  showToast('Foto galeri berhasil dihapus.')
}

// ---------- Aksi Tim Publikasi: Ekstrakurikuler & Prestasi Jenjang ----------
async function addEkskul() {
  const val = newEkskul.value.trim()
  if (!val) return
  const key = selectedLevelKey.value
  const current = levelExtras.value[key]
  const updated = {
    ...current,
    extracurriculars: [...current.extracurriculars, val],
  }
  levelExtras.value[key] = await saveLevelExtras(key, updated)
  newEkskul.value = ''
  showToast(`Ekstrakurikuler ditambahkan ke halaman ${key.toUpperCase()}!`)
}

async function removeEkskul(idx) {
  const key = selectedLevelKey.value
  const current = levelExtras.value[key]
  const updated = {
    ...current,
    extracurriculars: current.extracurriculars.filter((_, i) => i !== idx),
  }
  levelExtras.value[key] = await saveLevelExtras(key, updated)
  showToast('Ekstrakurikuler dihapus.')
}

async function addAchievement() {
  const val = newAchievement.value.trim()
  if (!val) return
  const key = selectedLevelKey.value
  const current = levelExtras.value[key]
  const updated = {
    ...current,
    achievements: [val, ...current.achievements],
  }
  levelExtras.value[key] = await saveLevelExtras(key, updated)
  newAchievement.value = ''
  showToast(`Prestasi ditambahkan ke halaman ${key.toUpperCase()}!`)
}

async function removeAchievement(idx) {
  const key = selectedLevelKey.value
  const current = levelExtras.value[key]
  const updated = {
    ...current,
    achievements: current.achievements.filter((_, i) => i !== idx),
  }
  levelExtras.value[key] = await saveLevelExtras(key, updated)
  showToast('Item prestasi dihapus.')
}

// ---------- Aksi Tim Publikasi: Profil & Info Sekolah ----------
async function handleCampusLifePhotoUpload(idx, event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploadingCampusPhotoIdx.value = idx
  try {
    const compressed = await compressImageFile(file, { maxWidth: 960, quality: 0.72 })
    siteProfileForm.value.campusLifePhotos[idx].image = compressed.preview
    showToast(`Foto fasilitas berhasil dikompres (${compressed.sizeKb} KB). Klik Simpan untuk menerapkan.`)
  } catch (err) {
    showToast(err.message || 'Gagal memproses foto fasilitas.')
  } finally {
    uploadingCampusPhotoIdx.value = null
    event.target.value = ''
  }
}

function addFacility() {
  const val = newFacility.value.trim()
  if (!val) return
  siteProfileForm.value.facilities.push(val)
  newFacility.value = ''
}

function removeFacility(idx) {
  siteProfileForm.value.facilities.splice(idx, 1)
}

function addScholarship() {
  const title = newScholarshipTitle.value.trim()
  const desc = newScholarshipDesc.value.trim()
  if (!title || !desc) {
    showToast('Lengkapi nama dan keterangan program beasiswa.')
    return
  }
  siteProfileForm.value.scholarships.push({ title, desc })
  newScholarshipTitle.value = ''
  newScholarshipDesc.value = ''
}

function removeScholarship(idx) {
  siteProfileForm.value.scholarships.splice(idx, 1)
}

async function handleSaveSiteProfile() {
  savingSiteProfile.value = true
  try {
    const saved = await saveSiteProfile(siteProfileForm.value)
    siteProfileForm.value = JSON.parse(JSON.stringify(saved))
    await refreshSiteProfile?.()
    showToast('Profil & info sekolah berhasil disimpan dan langsung tampil di website publik.')
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan profil sekolah.')
  } finally {
    savingSiteProfile.value = false
  }
}

async function handleResetDemo() {
  resetDemoData()
  resetPostForm()
  resetGalleryForm()
  await loadRoleData()
  await refreshSiteProfile?.()
  showToast('Data simulasi demo berhasil direset ke kondisi awal.')
}

function formatDate(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function formatDateTime(iso) {
  if (!iso) return '-'
  return `${formatDate(iso)}, ${formatTime(iso)}`
}

const DOC_LABELS = {
  kk: 'KK',
  akta: 'AKTA',
  rapor: 'RAPOR',
  foto: 'PAS FOTO',
}

function getDocLabel(key) {
  return DOC_LABELS[String(key || '').toLowerCase()] || String(key || '').toUpperCase()
}

function getOrderedDocs(docs = {}) {
  const preferredOrder = ['kk', 'akta', 'rapor', 'foto']
  const entries = Object.entries(docs || {})
  return entries.sort(([a], [b]) => {
    const ia = preferredOrder.indexOf(a.toLowerCase())
    const ib = preferredOrder.indexOf(b.toLowerCase())
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  })
}

onMounted(async () => {
  session.value = await getCurrentAdminSession()
  if (!session.value) {
    router.replace('/admin/login')
    return
  }
  await loadRoleData()
})
</script>

<template>
  <div v-if="session" class="min-h-screen flex flex-col lg:flex-row bg-slate-100">
    <!-- Toast Notification -->
    <div
      v-if="toastMessage"
      class="fixed top-5 right-5 z-50 bg-navy-900 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-xl border border-amber-400/40 flex items-center gap-2"
    >
      <CheckCircle2 class="w-4 h-4 text-amber-400 shrink-0" />
      <span>{{ toastMessage }}</span>
    </div>

    <!-- SIDEBAR PANEL ADMIN -->
    <aside class="lg:w-64 bg-navy-950 text-white flex flex-col shrink-0">
      <div class="p-5 border-b border-navy-800 flex items-center gap-3">
        <img
          src="/images/logo-sla-nusra.png"
          alt="Logo SLA Nusra"
          class="w-10 h-10 object-contain shrink-0"
        />
        <div class="leading-tight">
          <div class="font-extrabold text-sm tracking-tight">Panel Admin</div>
          <div class="text-[11px] text-amber-400 uppercase tracking-wider font-bold">SLA Nusra</div>
        </div>
      </div>

      <nav class="p-4 space-y-1.5 flex-1">
        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1">
          Menu Peran Anda
        </div>

        <!-- Menu Staf TU -->
        <template v-if="session.role === 'tu'">
          <div
            class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-navy-800 text-amber-300 font-bold text-sm"
          >
            <Users class="w-4 h-4" />
            <span>Verifikasi PPDB</span>
          </div>
          <div
            class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-slate-500 text-xs"
            title="Hanya dapat diakses oleh akun Tim Publikasi"
          >
            <span class="flex items-center gap-2">
              <Newspaper class="w-4 h-4" />
              <span>Konten Publikasi</span>
            </span>
            <Lock class="w-3.5 h-3.5" />
          </div>
        </template>

        <!-- Menu Tim Publikasi (3 Menu Lengkap & Rapi) -->
        <template v-else>
          <button
            type="button"
            @click="pubTab = 'berita'"
            :class="[
              'w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer',
              pubTab === 'berita'
                ? 'bg-navy-800 text-amber-300'
                : 'text-slate-300 hover:bg-navy-900 hover:text-white',
            ]"
          >
            <Newspaper class="w-4 h-4" />
            <span>Berita & Prestasi</span>
          </button>

          <button
            type="button"
            @click="pubTab = 'galeri'"
            :class="[
              'w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer',
              pubTab === 'galeri'
                ? 'bg-navy-800 text-amber-300'
                : 'text-slate-300 hover:bg-navy-900 hover:text-white',
            ]"
          >
            <Images class="w-4 h-4" />
            <span>Galeri Kampus</span>
          </button>

          <button
            type="button"
            @click="pubTab = 'ekskul'"
            :class="[
              'w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer',
              pubTab === 'ekskul'
                ? 'bg-navy-800 text-amber-300'
                : 'text-slate-300 hover:bg-navy-900 hover:text-white',
            ]"
          >
            <Award class="w-4 h-4" />
            <span>Ekskul & Prestasi</span>
          </button>

          <button
            type="button"
            @click="pubTab = 'profil'"
            :class="[
              'w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-sm transition cursor-pointer',
              pubTab === 'profil'
                ? 'bg-navy-800 text-amber-300'
                : 'text-slate-300 hover:bg-navy-900 hover:text-white',
            ]"
          >
            <Building2 class="w-4 h-4" />
            <span>Profil & Info Sekolah</span>
          </button>

          <div
            class="mt-2 pt-2 border-t border-navy-800/80 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-slate-500 text-xs"
            title="Hanya dapat diakses oleh akun Staf TU demi keamanan data pribadi pendaftar"
          >
            <span class="flex items-center gap-2">
              <Users class="w-4 h-4" />
              <span>Verifikasi PPDB</span>
            </span>
            <Lock class="w-3.5 h-3.5" />
          </div>
        </template>
      </nav>

      <div class="p-4 border-t border-navy-800 space-y-2">
        <RouterLink
          to="/"
          target="_blank"
          class="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-navy-800 hover:bg-navy-700 text-slate-200 px-3 py-2.5 rounded-xl transition"
        >
          <span>Lihat Website Publik</span>
          <ExternalLink class="w-3.5 h-3.5" />
        </RouterLink>
      </div>
    </aside>

    <!-- KONTEN UTAMA PANEL ADMIN -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Top Bar Internal -->
      <header class="bg-white border-b border-slate-200 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-lg sm:text-xl font-extrabold text-navy-900">
            {{ currentHeaderInfo.title }}
          </h1>
          <p class="text-xs text-slate-500">
            {{ currentHeaderInfo.subtitle }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
            <span class="w-6 h-6 rounded-full bg-navy-900 text-amber-400 font-extrabold text-[11px] flex items-center justify-center">
              {{ session.role === 'tu' ? 'TU' : 'TP' }}
            </span>
            <span>{{ session.email }}</span>
          </div>

          <button
            v-if="mode === 'demo'"
            type="button"
            @click="handleResetDemo"
            class="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl transition cursor-pointer"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span>Reset Demo</span>
          </button>

          <button
            type="button"
            @click="handleLogout"
            class="inline-flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <LogOut class="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main class="p-5 sm:p-8 flex-1">
        <!-- =================================================== -->
        <!-- PANEL 1: DASHBOARD STAF TU (Hanya berkas pendaftar) -->
        <!-- =================================================== -->
        <div v-if="session.role === 'tu'" class="space-y-6">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="bg-white rounded-2xl border border-slate-200 p-4">
              <div class="text-xs font-bold text-slate-500">Total Pendaftar</div>
              <div class="text-2xl font-extrabold text-navy-900 mt-1">{{ stats.total }}</div>
            </div>
            <div class="bg-amber-50 rounded-2xl border border-amber-200 p-4">
              <div class="text-xs font-bold text-amber-800">Data Diterima (Baru)</div>
              <div class="text-2xl font-extrabold text-amber-900 mt-1">{{ stats.pending }}</div>
            </div>
            <div class="bg-rose-50 rounded-2xl border border-rose-200 p-4">
              <div class="text-xs font-bold text-rose-800">Perlu Perbaikan</div>
              <div class="text-2xl font-extrabold text-rose-900 mt-1">{{ stats.revision }}</div>
            </div>
            <div class="bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
              <div class="text-xs font-bold text-emerald-800">Terverifikasi</div>
              <div class="text-2xl font-extrabold text-emerald-900 mt-1">{{ stats.verified }}</div>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div class="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div class="relative flex-1">
                <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="Cari nama, nomor pendaftaran, atau asal sekolah..."
                  class="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <select
                v-model="tahunAjaranFilter"
                class="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold"
              >
                <option value="Semua">Semua Tahun Ajaran</option>
                <option v-for="ta in academicYearOptions" :key="ta" :value="ta">
                  TA {{ ta }}
                </option>
              </select>
              <select
                v-model="statusFilter"
                class="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold"
              >
                <option value="Semua">Semua Status</option>
                <option value="Data Diterima">Data Diterima</option>
                <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                <option value="Terverifikasi">Terverifikasi</option>
              </select>
              <select
                v-model="jenjangFilter"
                class="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold"
              >
                <option value="Semua">Semua Jenjang</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
                <option value="SMK">SMK</option>
              </select>
            </div>

            <button
              type="button"
              @click="exportCsv"
              class="inline-flex items-center justify-center gap-1.5 bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer shrink-0"
            >
              <Download class="w-4 h-4" />
              <span>Unduh Rekap Excel (CSV)</span>
            </button>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th class="px-4 py-3.5 font-bold">No. Pendaftaran</th>
                    <th class="px-4 py-3.5 font-bold">Calon Murid</th>
                    <th class="px-4 py-3.5 font-bold">Jenjang</th>
                    <th class="px-4 py-3.5 font-bold">Tanggal &amp; Jam</th>
                    <th class="px-4 py-3.5 font-bold">Status</th>
                    <th class="px-4 py-3.5 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-if="filteredApplicants.length === 0">
                    <td colspan="6" class="px-4 py-10 text-center text-slate-500">
                      Tidak ada pendaftar sesuai filter.
                    </td>
                  </tr>
                  <tr
                    v-for="app in filteredApplicants"
                    :key="app.id"
                    class="hover:bg-slate-50/80 transition"
                  >
                    <td class="px-4 py-3.5 whitespace-nowrap">
                      <div class="font-extrabold text-navy-900">{{ app.registration_number }}</div>
                      <div class="text-[11px] font-semibold text-teal-700 mt-0.5">
                        TA {{ app.academic_year || DEFAULT_SITE_PROFILE.academicYear }}
                      </div>
                    </td>
                    <td class="px-4 py-3.5">
                      <div class="font-bold text-slate-900">{{ app.full_name }}</div>
                      <div class="text-xs text-slate-500">{{ app.origin_school }} • Ortu: {{ app.parent_name }}</div>
                    </td>
                    <td class="px-4 py-3.5">
                      <span class="font-bold text-navy-900">{{ app.jenjang }}</span>
                      <div class="text-xs text-slate-500">{{ app.jurusan }}</div>
                    </td>
                    <td class="px-4 py-3.5 text-xs whitespace-nowrap">
                      <div class="font-semibold text-slate-700">{{ formatDate(app.created_at) }}</div>
                      <div class="text-[11px] text-slate-500 mt-0.5">Pukul {{ formatTime(app.created_at) }}</div>
                    </td>
                    <td class="px-4 py-3.5">
                      <StatusBadge :status="app.status" />
                    </td>
                    <td class="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        @click="openApplicantDetail(app)"
                        class="inline-flex items-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition cursor-pointer"
                      >
                        <Eye class="w-3.5 h-3.5" />
                        <span>Periksa & Verifikasi</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ======================================================= -->
        <!-- PANEL 2A: TIM PUBLIKASI — BERITA & PRESTASI (CRUD)      -->
        <!-- ======================================================= -->
        <div v-else-if="pubTab === 'berita'" class="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div class="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <div class="flex items-center gap-2">
                <Pencil v-if="editingPostId" class="w-5 h-5 text-amber-600" />
                <Plus v-else class="w-5 h-5 text-teal-700" />
                <h2 class="text-lg font-extrabold text-navy-900">
                  {{ editingPostId ? 'Edit Berita / Prestasi' : 'Tulis Berita / Prestasi Baru' }}
                </h2>
              </div>
              <button
                v-if="editingPostId"
                type="button"
                @click="resetPostForm"
                class="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Batal Edit
              </button>
            </div>

            <form @submit.prevent="handleSavePost" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Judul Berita / Prestasi *</label>
                <input
                  v-model="postForm.title"
                  type="text"
                  required
                  placeholder="Contoh: Tim Futsal SLA Nusra Juara Turnamen Pelajar"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
                  <select
                    v-model="postForm.category"
                    class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="Berita">Berita</option>
                    <option value="Prestasi">Prestasi</option>
                    <option value="Kegiatan">Kegiatan</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-1">Jenjang Terkait</label>
                  <select
                    v-model="postForm.jenjang"
                    class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="Umum">Umum (Semua)</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA</option>
                    <option value="SMK">SMK</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Ringkasan Singkat (1–2 kalimat) *</label>
                <textarea
                  v-model="postForm.summary"
                  rows="2"
                  required
                  placeholder="Tampil di kartu beranda agar menarik minat baca..."
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Isi Lengkap Berita *</label>
                <textarea
                  v-model="postForm.content"
                  rows="4"
                  required
                  placeholder="Ceritakan detail kegiatan, prestasi, atau pengumuman sekolah..."
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                ></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">
                  Foto Kegiatan (opsional, dikompres otomatis)
                </label>
                <div class="flex items-center gap-3">
                  <label
                    class="inline-flex items-center gap-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-navy-900 px-4 py-2.5 rounded-xl cursor-pointer transition"
                  >
                    <FileUp class="w-4 h-4 text-teal-700" />
                    <span>{{ uploadingPhoto ? 'Mengompres...' : postForm.image_url ? 'Ganti Foto' : 'Pilih Foto' }}</span>
                    <input type="file" accept="image/*" class="hidden" @change="handlePostPhoto" />
                  </label>
                  <img
                    v-if="postForm.image_url"
                    :src="postForm.image_url"
                    alt="Preview"
                    class="w-12 h-12 rounded-lg object-cover border border-slate-200"
                  />
                  <button
                    v-if="postForm.image_url"
                    type="button"
                    @click="postForm.image_url = ''"
                    class="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus foto
                  </button>
                </div>
              </div>

              <div class="flex gap-2">
                <button
                  type="submit"
                  :disabled="publishing"
                  class="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm py-3 rounded-xl shadow-sm transition cursor-pointer"
                >
                  {{ publishing ? 'Menyimpan...' : editingPostId ? 'Simpan Perubahan Berita' : 'Terbitkan Berita ke Beranda' }}
                </button>
                <button
                  v-if="editingPostId"
                  type="button"
                  @click="resetPostForm"
                  class="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>

          <div class="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 class="text-lg font-extrabold text-navy-900">
                Berita & Konten Terbit ({{ posts.length }})
              </h2>
              <span class="text-xs text-slate-500 inline-flex items-center gap-1">
                <ShieldCheck class="w-3.5 h-3.5 text-teal-700" />
                Klik ikon pensil untuk mengedit
              </span>
            </div>

            <div class="space-y-3">
              <div
                v-for="post in posts"
                :key="post.id"
                :class="[
                  'rounded-xl border p-4 flex items-start justify-between gap-3 transition',
                  editingPostId === post.id
                    ? 'border-amber-400 bg-amber-50/50'
                    : 'border-slate-200 hover:bg-slate-50/70',
                ]"
              >
                <div class="flex items-start gap-3 min-w-0">
                  <img
                    v-if="post.image_url"
                    :src="post.image_url"
                    :alt="post.title"
                    class="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0 hidden sm:block"
                  />
                  <div class="space-y-1 min-w-0">
                    <div class="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span class="px-2 py-0.5 rounded bg-navy-900/10 text-navy-900">{{ post.category }}</span>
                      <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800">{{ post.jenjang }}</span>
                      <span class="text-slate-400 font-normal">{{ formatDate(post.published_at) }}</span>
                    </div>
                    <h3 class="font-extrabold text-sm text-navy-900">{{ post.title }}</h3>
                    <p class="text-xs text-slate-600 line-clamp-2">{{ post.summary }}</p>
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    @click="startEditPost(post)"
                    class="text-navy-900 hover:bg-navy-900/10 p-2 rounded-lg cursor-pointer"
                    title="Edit berita"
                  >
                    <Pencil class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    @click="handleDeletePost(post.id)"
                    class="text-rose-600 hover:bg-rose-50 p-2 rounded-lg cursor-pointer"
                    title="Hapus berita"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ======================================================= -->
        <!-- PANEL 2B: TIM PUBLIKASI — GALERI KAMPUS                 -->
        <!-- ======================================================= -->
        <div v-else-if="pubTab === 'galeri'" class="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div class="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <div class="flex items-center gap-2">
                <Images class="w-5 h-5 text-teal-700" />
                <h2 class="text-lg font-extrabold text-navy-900">
                  {{ editingGalleryId ? 'Edit Foto Galeri' : 'Tambah Foto Galeri Baru' }}
                </h2>
              </div>
              <button
                v-if="editingGalleryId"
                type="button"
                @click="resetGalleryForm"
                class="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Batal Edit
              </button>
            </div>

            <form @submit.prevent="handleSaveGallery" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Judul / Keterangan Foto *</label>
                <input
                  v-model="galleryForm.title"
                  type="text"
                  required
                  placeholder="Contoh: Upacara Bendera & Kegiatan Asrama"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Label / Unit</label>
                <select
                  v-model="galleryForm.tag"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
                >
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                  <option value="SMK">SMK</option>
                  <option value="Asrama">Asrama</option>
                  <option value="Kegiatan">Kegiatan</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Foto (otomatis dikompres agar ringan di jaringan lemah) *
                </label>
                <div class="space-y-2.5">
                  <label
                    class="inline-flex items-center gap-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-navy-900 px-4 py-2.5 rounded-xl cursor-pointer transition"
                  >
                    <FileUp class="w-4 h-4 text-teal-700" />
                    <span>{{ uploadingGalleryPhoto ? 'Mengompres foto...' : galleryForm.image ? 'Ganti Foto' : 'Unggah Foto Galeri' }}</span>
                    <input type="file" accept="image/*" class="hidden" @change="handleGalleryPhoto" />
                  </label>
                  <div v-if="galleryForm.image" class="rounded-xl overflow-hidden border border-slate-200 h-40 bg-slate-100">
                    <img :src="galleryForm.image" alt="Pratinjau galeri" class="w-full h-full object-cover" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                :disabled="savingGallery"
                class="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm py-3 rounded-xl shadow-sm transition cursor-pointer"
              >
                {{ savingGallery ? 'Menyimpan...' : editingGalleryId ? 'Simpan Perubahan Foto' : 'Tambahkan ke Galeri Beranda' }}
              </button>
            </form>
          </div>

          <div class="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 class="text-lg font-extrabold text-navy-900">
                Foto Galeri Tampil di Beranda ({{ gallery.length }})
              </h2>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                v-for="item in gallery"
                :key="item.id"
                :class="[
                  'rounded-xl overflow-hidden border transition',
                  editingGalleryId === item.id ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200',
                ]"
              >
                <div class="h-36 bg-slate-200 overflow-hidden">
                  <img :src="item.image" :alt="item.title" class="w-full h-full object-cover" />
                </div>
                <div class="p-3 flex items-center justify-between gap-2 bg-white">
                  <div class="min-w-0">
                    <div class="font-bold text-xs text-navy-900 truncate">{{ item.title }}</div>
                    <span class="text-[10px] font-bold text-slate-500">{{ item.tag }}</span>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      @click="startEditGallery(item)"
                      class="p-1.5 rounded-lg text-navy-900 hover:bg-navy-900/10 cursor-pointer"
                      title="Edit foto"
                    >
                      <Pencil class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      @click="handleDeleteGallery(item.id)"
                      class="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Hapus foto"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ======================================================= -->
        <!-- PANEL 2C: TIM PUBLIKASI - EKSKUL & PRESTASI JENJANG     -->
        <!-- ======================================================= -->
        <div v-else-if="pubTab === 'ekskul'" class="space-y-6">
          <!-- Pilihan Jenjang -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div class="text-sm font-bold text-navy-900">Pilih Jenjang yang Ingin Diperbarui:</div>
            <div class="flex gap-2">
              <button
                v-for="lvl in ['smp', 'sma', 'smk']"
                :key="lvl"
                type="button"
                @click="selectedLevelKey = lvl"
                :class="[
                  'px-5 py-2 rounded-xl text-xs font-extrabold uppercase transition cursor-pointer',
                  selectedLevelKey === lvl
                    ? 'bg-navy-900 text-amber-400'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                ]"
              >
                {{ lvl }} Advent Nusra
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Kelola Ekstrakurikuler -->
            <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Sparkles class="w-5 h-5 text-amber-500" />
                <h2 class="text-base font-extrabold text-navy-900">
                  Ekstrakurikuler {{ selectedLevelKey.toUpperCase() }} ({{ levelExtras[selectedLevelKey]?.extracurriculars?.length || 0 }})
                </h2>
              </div>

              <form @submit.prevent="addEkskul" class="flex gap-2">
                <input
                  v-model="newEkskul"
                  type="text"
                  placeholder="Tambah ekstrakurikuler (misal: Drumband)"
                  class="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
                <button
                  type="submit"
                  class="bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer shrink-0"
                >
                  + Tambah
                </button>
              </form>

              <div class="flex flex-wrap gap-2">
                <span
                  v-for="(item, idx) in levelExtras[selectedLevelKey]?.extracurriculars"
                  :key="`${item}-${idx}`"
                  class="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200"
                >
                  <span>{{ item }}</span>
                  <button
                    type="button"
                    @click="removeEkskul(idx)"
                    class="text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hapus"
                  >
                    <X class="w-3.5 h-3.5" />
                  </button>
                </span>
              </div>
            </div>

            <!-- Kelola Sorotan Prestasi -->
            <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Award class="w-5 h-5 text-indigo-600" />
                <h2 class="text-base font-extrabold text-navy-900">
                  Sorotan Prestasi {{ selectedLevelKey.toUpperCase() }} ({{ levelExtras[selectedLevelKey]?.achievements?.length || 0 }})
                </h2>
              </div>

              <form @submit.prevent="addAchievement" class="flex gap-2">
                <input
                  v-model="newAchievement"
                  type="text"
                  placeholder="Tambah prestasi baru..."
                  class="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
                <button
                  type="submit"
                  class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl cursor-pointer shrink-0"
                >
                  + Tambah
                </button>
              </form>

              <ul class="space-y-2">
                <li
                  v-for="(ach, idx) in levelExtras[selectedLevelKey]?.achievements"
                  :key="`${ach}-${idx}`"
                  class="flex items-start justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-700"
                >
                  <span>{{ ach }}</span>
                  <button
                    type="button"
                    @click="removeAchievement(idx)"
                    class="text-rose-600 hover:bg-rose-50 p-1 rounded cursor-pointer shrink-0"
                    title="Hapus prestasi"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- ======================================================= -->
        <!-- PANEL 2D: TIM PUBLIKASI - PROFIL & INFO SEKOLAH         -->
        <!-- ======================================================= -->
        <div v-else class="space-y-6">
          <!-- Bar Simpan Cepat -->
          <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-extrabold text-navy-900">
                Pengaturan Konten Publik SLA Nusra
              </div>
              <p class="text-xs text-slate-500">
                Perubahan di sini langsung memperbarui halaman Beranda, Tentang Sekolah, dan Footer publik.
              </p>
            </div>
            <button
              type="button"
              @click="handleSaveSiteProfile"
              :disabled="savingSiteProfile"
              class="inline-flex items-center gap-2 bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Save class="w-4 h-4 text-amber-400" />
              <span>{{ savingSiteProfile ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
            </button>
          </div>

          <!-- 1. Info Umum, Statistik & Kontak PPDB -->
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 class="text-base font-extrabold text-navy-900 border-b border-slate-100 pb-3">
              1. Info Umum, Statistik Siswa &amp; Kontak Resmi
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Tahun Ajaran PPDB</label>
                <input
                  v-model="siteProfileForm.academicYear"
                  type="text"
                  placeholder="2027/2028"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Total Siswa Aktif</label>
                <input
                  v-model="siteProfileForm.studentCount"
                  type="text"
                  placeholder="397"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Jumlah Guru</label>
                <input
                  v-model="siteProfileForm.teacherCount"
                  type="text"
                  placeholder="33"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Jumlah Staf</label>
                <input
                  v-model="siteProfileForm.staffCount"
                  type="text"
                  placeholder="9"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Siswa SMP</label>
                <input
                  v-model="siteProfileForm.smpStudents"
                  type="text"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Siswa SMA</label>
                <input
                  v-model="siteProfileForm.smaStudents"
                  type="text"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Siswa SMK</label>
                <input
                  v-model="siteProfileForm.smkStudents"
                  type="text"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Telepon Kantor</label>
                <input
                  v-model="siteProfileForm.phoneDisplay"
                  type="text"
                  placeholder="(0380) 8551154"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">No. WA TU (Format 62...)</label>
                <input
                  v-model="siteProfileForm.whatsappNumber"
                  type="text"
                  placeholder="6281236689301"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Tampilan No. WA di Footer</label>
                <input
                  v-model="siteProfileForm.whatsappDisplay"
                  type="text"
                  placeholder="0812-3668-9301"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Email Resmi Sekolah</label>
                <input
                  v-model="siteProfileForm.email"
                  type="email"
                  placeholder="info@slanusra.sch.id"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>
            </div>
          </div>

          <!-- 2. Visi & Misi + Pimpinan Unit -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 class="text-base font-extrabold text-navy-900 border-b border-slate-100 pb-3">
                2. Visi &amp; Misi Resmi Sekolah
              </h2>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Visi SLA Nusra</label>
                <textarea
                  v-model="siteProfileForm.vision"
                  rows="3"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                ></textarea>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Misi SLA Nusra</label>
                <textarea
                  v-model="siteProfileForm.mission"
                  rows="4"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                ></textarea>
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 class="text-base font-extrabold text-navy-900 border-b border-slate-100 pb-3">
                3. Pimpinan Unit SLA Nusra
              </h2>
              <div class="space-y-3">
                <div
                  v-for="(leader, idx) in siteProfileForm.leaders"
                  :key="idx"
                  class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3"
                >
                  <div>
                    <label class="block text-[11px] font-bold text-slate-500 mb-1">Jabatan</label>
                    <input
                      v-model="leader.role"
                      type="text"
                      class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none focus:border-navy-900"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-500 mb-1">Nama &amp; Gelar</label>
                    <input
                      v-model="leader.name"
                      type="text"
                      class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold outline-none focus:border-navy-900"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 4. Foto Kehidupan Asrama & Fasilitas Kampus -->
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <h2 class="text-base font-extrabold text-navy-900 border-b border-slate-100 pb-3">
              4. Foto &amp; Daftar Fasilitas Kampus (Halaman Tentang)
            </h2>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div
                v-for="(card, idx) in siteProfileForm.campusLifePhotos"
                :key="idx"
                class="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
              >
                <div class="relative h-36 bg-slate-200 overflow-hidden">
                  <img
                    :src="card.image"
                    :alt="card.title"
                    class="w-full h-full object-cover"
                  />
                  <label
                    class="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 bg-navy-900/90 hover:bg-navy-800 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg cursor-pointer shadow-sm transition"
                  >
                    <FileUp class="w-3.5 h-3.5 text-amber-400" />
                    <span>{{ uploadingCampusPhotoIdx === idx ? 'Mengompres...' : 'Ganti Foto' }}</span>
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      @change="handleCampusLifePhotoUpload(idx, $event)"
                    />
                  </label>
                </div>
                <div class="p-4 space-y-2.5 flex-1">
                  <input
                    v-model="card.badge"
                    type="text"
                    placeholder="Label kategori"
                    class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold outline-none focus:border-navy-900"
                  />
                  <input
                    v-model="card.title"
                    type="text"
                    placeholder="Judul kartu fasilitas"
                    class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold outline-none focus:border-navy-900"
                  />
                  <textarea
                    v-model="card.desc"
                    rows="2"
                    placeholder="Deskripsi singkat..."
                    class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-navy-900"
                  ></textarea>
                </div>
              </div>
            </div>

            <!-- Kelola Daftar Tag Fasilitas -->
            <div class="pt-3 border-t border-slate-100 space-y-3">
              <div class="text-xs font-bold uppercase tracking-wider text-slate-500">
                Daftar Sarana &amp; Prasarana ({{ siteProfileForm.facilities.length }})
              </div>
              <form @submit.prevent="addFacility" class="flex gap-2 max-w-md">
                <input
                  v-model="newFacility"
                  type="text"
                  placeholder="Tambah fasilitas (misal: Studio Musik)"
                  class="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-navy-900"
                />
                <button
                  type="submit"
                  class="bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer shrink-0"
                >
                  + Tambah
                </button>
              </form>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="(fac, idx) in siteProfileForm.facilities"
                  :key="`${fac}-${idx}`"
                  class="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold pl-3 pr-2 py-1.5 rounded-full"
                >
                  <span>{{ fac }}</span>
                  <button
                    type="button"
                    @click="removeFacility(idx)"
                    class="text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Hapus fasilitas"
                  >
                    <X class="w-3.5 h-3.5" />
                  </button>
                </span>
              </div>
            </div>
          </div>

          <!-- 5. Program Beasiswa -->
          <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 class="text-base font-extrabold text-navy-900 border-b border-slate-100 pb-3">
              5. Program Beasiswa (Halaman Tentang)
            </h2>

            <div class="space-y-3">
              <div
                v-for="(item, idx) in siteProfileForm.scholarships"
                :key="idx"
                class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
              >
                <div class="flex items-center justify-between gap-2">
                  <input
                    v-model="item.title"
                    type="text"
                    class="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold outline-none focus:border-navy-900"
                  />
                  <button
                    type="button"
                    @click="removeScholarship(idx)"
                    class="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Hapus program beasiswa"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  v-model="item.desc"
                  rows="2"
                  class="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm outline-none focus:border-navy-900"
                ></textarea>
              </div>
            </div>

            <form
              @submit.prevent="addScholarship"
              class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100"
            >
              <input
                v-model="newScholarshipTitle"
                type="text"
                placeholder="Nama beasiswa baru..."
                class="sm:col-span-4 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-navy-900"
              />
              <input
                v-model="newScholarshipDesc"
                type="text"
                placeholder="Keterangan singkat program beasiswa..."
                class="sm:col-span-6 rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-navy-900"
              />
              <button
                type="submit"
                class="sm:col-span-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
              >
                + Tambah
              </button>
            </form>
          </div>

          <!-- Tombol Simpan Bawah -->
          <div class="flex justify-end">
            <button
              type="button"
              @click="handleSaveSiteProfile"
              :disabled="savingSiteProfile"
              class="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Save class="w-4 h-4" />
              <span>{{ savingSiteProfile ? 'Menyimpan...' : 'Simpan Semua Perubahan Profil' }}</span>
            </button>
          </div>
        </div>
      </main>
    </div>

    <!-- MODAL VERIFIKASI PENDAFTAR (KHUSUS TU) -->
    <div
      v-if="selectedApplicant"
      @click.self="selectedApplicant = null"
      class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div class="bg-navy-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div class="text-xs text-amber-300 font-bold">{{ selectedApplicant.registration_number }}</div>
            <h3 class="text-lg font-extrabold">{{ selectedApplicant.full_name }}</h3>
          </div>
          <button
            type="button"
            @click="selectedApplicant = null"
            class="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="p-6 space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div><span class="text-xs text-slate-500 block">Jenjang & Program</span><strong>{{ selectedApplicant.jenjang }} - {{ selectedApplicant.jurusan }}</strong></div>
            <div><span class="text-xs text-slate-500 block">Tahun Ajaran / Status Tinggal</span><strong>TA {{ selectedApplicant.academic_year || DEFAULT_SITE_PROFILE.academicYear }} • {{ selectedApplicant.boarding_option }}</strong></div>
            <div><span class="text-xs text-slate-500 block">TTL / Gender</span><strong>{{ selectedApplicant.birth_place }}, {{ selectedApplicant.birth_date }} ({{ selectedApplicant.gender }})</strong></div>
            <div><span class="text-xs text-slate-500 block">Asal Sekolah</span><strong>{{ selectedApplicant.origin_school }}</strong></div>
            <div><span class="text-xs text-slate-500 block">Orang Tua / Wali</span><strong>{{ selectedApplicant.parent_name }} ({{ selectedApplicant.parent_job || '-' }})</strong></div>
            <div><span class="text-xs text-slate-500 block">No. HP / WhatsApp</span><strong>{{ selectedApplicant.parent_phone }}</strong></div>
            <div><span class="text-xs text-slate-500 block">Waktu Mendaftar</span><strong>{{ formatDateTime(selectedApplicant.created_at) }}</strong></div>
            <div class="sm:col-span-2"><span class="text-xs text-slate-500 block">Alamat</span><strong>{{ selectedApplicant.address }}</strong></div>
          </div>

          <div class="space-y-2">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-500">
              Kelengkapan Dokumen Unggahan
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div
                v-for="[key, doc] in getOrderedDocs(selectedApplicant.documents)"
                :key="key"
                :class="[
                  'p-3 rounded-xl border flex items-center justify-between gap-2',
                  doc?.uploaded ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200',
                ]"
              >
                <div class="min-w-0">
                  <div class="font-extrabold uppercase text-navy-900">{{ getDocLabel(key) }}</div>
                  <div class="truncate text-slate-600">
                    {{ doc?.uploaded ? `${doc.name} (${doc.sizeKb} KB)` : 'Belum diunggah' }}
                  </div>
                </div>
                <button
                  v-if="doc?.preview"
                  type="button"
                  @click="previewDoc = { label: getDocLabel(key), name: doc.name, preview: doc.preview }"
                  class="relative group shrink-0 cursor-pointer"
                  title="Klik untuk memperbesar foto berkas"
                >
                  <img
                    :src="doc.preview"
                    :alt="getDocLabel(key)"
                    class="w-11 h-11 rounded object-cover border border-slate-200 group-hover:ring-2 group-hover:ring-navy-900 transition"
                  />
                </button>
              </div>
            </div>
          </div>

          <div class="space-y-3 pt-3 border-t border-slate-200">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1.5">Keputusan Status Verifikasi</label>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="st in ['Data Diterima', 'Perlu Perbaikan', 'Terverifikasi']"
                  :key="st"
                  type="button"
                  @click="verifyStatus = st"
                  :class="[
                    'py-2.5 px-2 rounded-xl text-xs font-bold border-2 transition cursor-pointer',
                    verifyStatus === st
                      ? 'border-navy-900 bg-navy-900 text-amber-400'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                  ]"
                >
                  {{ st }}
                </button>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">
                Catatan untuk Orang Tua (tampil di halaman Cek Status)
              </label>
              <textarea
                v-model="verifyNote"
                rows="3"
                placeholder="Contoh: Seluruh berkas valid / Mohon unggah ulang foto Rapor..."
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
              ></textarea>
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                @click="selectedApplicant = null"
                class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                :disabled="savingVerify"
                @click="saveVerification"
                class="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm shadow-sm cursor-pointer"
              >
                {{ savingVerify ? 'Menyimpan...' : 'Simpan Verifikasi' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- LIGHTBOX PRATINJAU BESAR BERKAS PENDAFTAR (KHUSUS TU) -->
    <div
      v-if="previewDoc"
      @click.self="previewDoc = null"
      class="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
        <div class="bg-navy-900 text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs font-extrabold uppercase text-amber-300">{{ previewDoc.label }}</div>
            <div class="text-xs text-slate-300 truncate">{{ previewDoc.name }}</div>
          </div>
          <button
            type="button"
            @click="previewDoc = null"
            class="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="p-4 bg-slate-100 flex items-center justify-center max-h-[80vh] overflow-auto">
          <img
            :src="previewDoc.preview"
            :alt="previewDoc.label"
            class="max-h-[72vh] w-auto rounded-lg shadow-sm object-contain"
          />
        </div>
      </div>
    </div>
  </div>
</template>
