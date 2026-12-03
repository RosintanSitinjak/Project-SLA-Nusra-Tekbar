import { supabase, isSupabaseConfigured } from './supabase'
import { SEED_APPLICANTS, SEED_POSTS, SEED_GALLERY } from '../data/seedData'
import { LEVELS_DATA } from '../config/school'

const KEYS = {
  APPLICANTS: 'slanusra_applicants_v3',
  POSTS: 'slanusra_posts_v3',
  GALLERY: 'slanusra_gallery_v2',
  LEVEL_EXTRAS: 'slanusra_level_extras_v1',
  SITE_PROFILE: 'slanusra_site_profile_v1',
  SESSION: 'slanusra_demo_session_v3',
  REMEMBER_EMAIL: 'slanusra_remember_email_v1',
  DATA_SAVER: 'slanusra_data_saver_v1',
  LAST_REG: 'slanusra_last_reg_v1',
}

function clonePlain(value) {
  return JSON.parse(JSON.stringify(value))
}

// ---------- Helpers Mode Demo Lokal ----------
function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback))
      return clonePlain(fallback)
    }
    return JSON.parse(raw)
  } catch {
    return clonePlain(fallback)
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function generateLocalRegNumber(existingList) {
  const year = new Date().getFullYear()
  const nextNum = existingList.length + 1
  return `SLAN-${year}-${String(nextNum).padStart(4, '0')}`
}

export function getAppMode() {
  return isSupabaseConfigured ? 'supabase' : 'demo'
}

export function getDataSaverPreference() {
  return localStorage.getItem(KEYS.DATA_SAVER) === 'true'
}

export function setDataSaverPreference(enabled) {
  localStorage.setItem(KEYS.DATA_SAVER, enabled ? 'true' : 'false')
}

export function resetDemoData() {
  writeLocal(KEYS.APPLICANTS, SEED_APPLICANTS)
  writeLocal(KEYS.POSTS, SEED_POSTS)
  writeLocal(KEYS.GALLERY, SEED_GALLERY)
  localStorage.removeItem(KEYS.LEVEL_EXTRAS)
  localStorage.removeItem(KEYS.SITE_PROFILE)
  localStorage.removeItem(KEYS.LAST_REG)
}

export function getLastDeviceRegistration() {
  try {
    const raw = localStorage.getItem(KEYS.LAST_REG)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveLastDeviceRegistration(record) {
  try {
    localStorage.setItem(
      KEYS.LAST_REG,
      JSON.stringify({
        registration_number: record.registration_number,
        full_name: record.full_name,
        jenjang: record.jenjang,
        birth_date: record.birth_date || '',
      })
    )
  } catch {
    // ignore storage error
  }
}

function normalizeName(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function normalizePhone(str) {
  return String(str || '').replace(/\D/g, '')
}

// ---------- POSTS (Berita, Prestasi, Kegiatan — F1 & F4 Publikasi) ----------
export async function fetchPosts(jenjangFilter = 'Semua') {
  if (isSupabaseConfigured) {
    let query = supabase
      .from('posts')
      .select('*')
      .order('published_at', { ascending: false })

    if (jenjangFilter && jenjangFilter !== 'Semua') {
      query = query.eq('jenjang', jenjangFilter)
    }
    const { data, error } = await query
    if (error) throw error
    return data || []
  }

  const posts = readLocal(KEYS.POSTS, SEED_POSTS)
  const sorted = [...posts].sort(
    (a, b) => new Date(b.published_at) - new Date(a.published_at)
  )
  if (jenjangFilter && jenjangFilter !== 'Semua') {
    return sorted.filter((p) => p.jenjang.toLowerCase() === jenjangFilter.toLowerCase())
  }
  return sorted
}

export async function createPost(postInput) {
  const newPost = {
    title: postInput.title.trim(),
    category: postInput.category || 'Berita',
    jenjang: postInput.jenjang || 'Umum',
    summary: postInput.summary.trim(),
    content: postInput.content.trim(),
    image_url: postInput.image_url || '',
    theme: postInput.theme || 'navy',
    author_name: postInput.author_name || 'Tim Publikasi SLA Nusra',
    published_at: new Date().toISOString(),
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('posts')
      .insert([newPost])
      .select()
      .single()
    if (error) throw error
    return data
  }

  const posts = readLocal(KEYS.POSTS, SEED_POSTS)
  const created = { id: `post-${Date.now()}`, ...newPost }
  posts.unshift(created)
  writeLocal(KEYS.POSTS, posts)
  return created
}

export async function updatePost(postId, updates) {
  const cleanUpdates = {
    title: updates.title.trim(),
    category: updates.category || 'Berita',
    jenjang: updates.jenjang || 'Umum',
    summary: updates.summary.trim(),
    content: updates.content.trim(),
    image_url: updates.image_url ?? '',
    theme: updates.theme || 'navy',
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('posts')
      .update(cleanUpdates)
      .eq('id', postId)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const posts = readLocal(KEYS.POSTS, SEED_POSTS)
  const idx = posts.findIndex((p) => p.id === postId)
  if (idx === -1) throw new Error('Berita tidak ditemukan.')
  posts[idx] = { ...posts[idx], ...cleanUpdates }
  writeLocal(KEYS.POSTS, posts)
  return posts[idx]
}

export async function deletePost(postId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (error) throw error
    return true
  }

  const posts = readLocal(KEYS.POSTS, SEED_POSTS)
  writeLocal(
    KEYS.POSTS,
    posts.filter((p) => p.id !== postId)
  )
  return true
}

// ---------- GALERI KAMPUS (Tim Publikasi -> Beranda) ----------
export async function fetchGallery() {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('gallery_items')
        .select('*')
        .order('created_at', { ascending: false })
      if (!error && Array.isArray(data)) {
        return data.length > 0 ? data : clonePlain(SEED_GALLERY)
      }
    } catch {
      // fallback ke bawaan jika tabel belum dibuat
    }
    return clonePlain(SEED_GALLERY)
  }

  return readLocal(KEYS.GALLERY, SEED_GALLERY)
}

export async function createGalleryItem(item) {
  const payload = {
    title: item.title.trim(),
    tag: item.tag || 'Kegiatan',
    image: item.image || '/images/gerbang-slanusra.jpg',
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('gallery_items')
      .insert([payload])
      .select()
      .single()
    if (error) throw error
    return data
  }

  const list = readLocal(KEYS.GALLERY, SEED_GALLERY)
  const created = {
    id: `gal-${Date.now()}`,
    ...payload,
  }
  list.unshift(created)
  writeLocal(KEYS.GALLERY, list)
  return created
}

export async function updateGalleryItem(id, updates) {
  const payload = {
    title: updates.title.trim(),
    tag: updates.tag || 'Kegiatan',
    image: updates.image || '/images/gerbang-slanusra.jpg',
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('gallery_items')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const list = readLocal(KEYS.GALLERY, SEED_GALLERY)
  const idx = list.findIndex((g) => g.id === id)
  if (idx === -1) throw new Error('Item galeri tidak ditemukan.')
  list[idx] = {
    ...list[idx],
    ...payload,
  }
  writeLocal(KEYS.GALLERY, list)
  return list[idx]
}

export async function deleteGalleryItem(id) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('gallery_items').delete().eq('id', id)
    if (error) throw error
    return true
  }

  const list = readLocal(KEYS.GALLERY, SEED_GALLERY)
  writeLocal(
    KEYS.GALLERY,
    list.filter((g) => g.id !== id)
  )
  return true
}

// ---------- EKSTRAKURIKULER & PRESTASI PER JENJANG (Tim Publikasi -> Layar 2) ----------
function getDefaultLevelExtras() {
  return {
    smp: {
      extracurriculars: [...LEVELS_DATA.smp.extracurriculars],
      achievements: [...LEVELS_DATA.smp.achievements],
    },
    sma: {
      extracurriculars: [...LEVELS_DATA.sma.extracurriculars],
      achievements: [...LEVELS_DATA.sma.achievements],
    },
    smk: {
      extracurriculars: [...LEVELS_DATA.smk.extracurriculars],
      achievements: [...LEVELS_DATA.smk.achievements],
    },
  }
}

export async function fetchLevelExtras() {
  if (isSupabaseConfigured) {
    const merged = getDefaultLevelExtras()
    try {
      const { data, error } = await supabase.from('level_extras').select('*')
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (merged[row.level_key]) {
            merged[row.level_key] = {
              extracurriculars: Array.isArray(row.extracurriculars)
                ? row.extracurriculars
                : merged[row.level_key].extracurriculars,
              achievements: Array.isArray(row.achievements)
                ? row.achievements
                : merged[row.level_key].achievements,
            }
          }
        }
      }
    } catch {
      // fallback ke default jika tabel belum dibuat
    }
    return merged
  }

  return readLocal(KEYS.LEVEL_EXTRAS, getDefaultLevelExtras())
}

export async function saveLevelExtras(levelKey, payload) {
  const cleaned = {
    extracurriculars: [...(payload.extracurriculars || [])],
    achievements: [...(payload.achievements || [])],
  }

  if (isSupabaseConfigured) {
    const { error } = await supabase.from('level_extras').upsert(
      {
        level_key: levelKey,
        extracurriculars: cleaned.extracurriculars,
        achievements: cleaned.achievements,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'level_key' }
    )
    if (error) throw error
    return cleaned
  }

  const all = readLocal(KEYS.LEVEL_EXTRAS, getDefaultLevelExtras())
  all[levelKey] = cleaned
  writeLocal(KEYS.LEVEL_EXTRAS, all)
  return all[levelKey]
}

// ---------- APPLICANTS (PPDB 3 Langkah, Cek Status, Verifikasi TU — F2, F3, F4) ----------
export async function submitApplication(payload) {
  if (isSupabaseConfigured) {
    // Cek potensi pendaftaran ganda (Nama + Tanggal Lahir) sebelum menyimpan
    const { data: dupRows } = await supabase.rpc('check_duplicate_applicant', {
      p_full_name: payload.full_name.trim(),
      p_birth_date: payload.birth_date,
    })
    if (dupRows && dupRows.length > 0) {
      return { duplicate: true, existing: dupRows[0] }
    }

    // Generate registration number unik
    const year = new Date().getFullYear()
    const randomPart = String(Math.floor(1000 + Math.random() * 9000))
    const registration_number = `SLAN-${year}-${randomPart}`

    const record = {
      registration_number,
      academic_year: payload.academic_year || DEFAULT_SITE_PROFILE.academicYear,
      jenjang: payload.jenjang,
      jurusan: payload.jurusan || '-',
      boarding_option: payload.boarding_option || 'Asrama',
      full_name: payload.full_name.trim(),
      birth_place: payload.birth_place.trim(),
      birth_date: payload.birth_date,
      gender: payload.gender,
      origin_school: payload.origin_school.trim(),
      parent_name: payload.parent_name.trim(),
      parent_phone: payload.parent_phone.trim(),
      parent_job: payload.parent_job?.trim() || '-',
      address: payload.address.trim(),
      documents: payload.documents || {},
      status: 'Data Diterima',
      admin_note:
        'Data pendaftaran telah masuk ke sistem dan sedang menunggu pemeriksaan staf Tata Usaha.',
    }

    let { error } = await supabase.from('applicants').insert([record])
    if (error && String(error.message || '').toLowerCase().includes('academic_year')) {
      const { academic_year: _ignored, ...fallbackRecord } = record
      const retry = await supabase.from('applicants').insert([fallbackRecord])
      error = retry.error
    }
    if (error) throw error
    const result = {
      registration_number,
      full_name: record.full_name,
      jenjang: record.jenjang,
      birth_date: record.birth_date,
      status: record.status,
      created_at: new Date().toISOString(),
    }
    saveLastDeviceRegistration(result)
    return result
  }

  const applicants = readLocal(KEYS.APPLICANTS, SEED_APPLICANTS)
  const incomingName = normalizeName(payload.full_name)
  const incomingBirth = String(payload.birth_date || '').trim()
  const incomingPhone = normalizePhone(payload.parent_phone)

  // Cek pendaftaran ganda: (Nama + Tanggal Lahir sama) ATAU (Nama + No. HP Ortu sama)
  const existing = applicants.find((a) => {
    const sameName = normalizeName(a.full_name) === incomingName
    const sameBirth = incomingBirth && String(a.birth_date || '').trim() === incomingBirth
    const samePhone = incomingPhone && normalizePhone(a.parent_phone) === incomingPhone
    return sameName && (sameBirth || samePhone)
  })

  if (existing) {
    return {
      duplicate: true,
      existing: {
        registration_number: existing.registration_number,
        full_name: existing.full_name,
        jenjang: existing.jenjang,
        status: existing.status,
      },
    }
  }

  const registration_number = generateLocalRegNumber(applicants)
  const created = {
    id: `app-${Date.now()}`,
    registration_number,
    academic_year: payload.academic_year || DEFAULT_SITE_PROFILE.academicYear,
    jenjang: payload.jenjang,
    jurusan: payload.jurusan || '-',
    boarding_option: payload.boarding_option || 'Asrama',
    full_name: payload.full_name.trim(),
    birth_place: payload.birth_place.trim(),
    birth_date: payload.birth_date,
    gender: payload.gender,
    origin_school: payload.origin_school.trim(),
    parent_name: payload.parent_name.trim(),
    parent_phone: payload.parent_phone.trim(),
    parent_job: payload.parent_job?.trim() || '-',
    address: payload.address.trim(),
    documents: payload.documents || {},
    status: 'Data Diterima',
    admin_note:
      'Data pendaftaran telah masuk ke sistem dan sedang menunggu pemeriksaan staf Tata Usaha.',
    created_at: new Date().toISOString(),
  }

  applicants.unshift(created)
  writeLocal(KEYS.APPLICANTS, applicants)
  saveLastDeviceRegistration(created)
  return created
}

/**
 * Cek status aman privasi (verifikasi 2 kunci: Nomor Pendaftaran + Tanggal Lahir):
 * Hanya orang tua/calon murid yang mengetahui nomor pendaftaran DAN tanggal lahir yang cocok
 * yang dapat melihat statusnya — mencegah orang luar menebak nomor acak.
 */
export async function checkRegistrationStatus(regNumber, birthDate) {
  const normalized = regNumber.trim().toUpperCase()
  const cleanBirth = String(birthDate || '').trim()
  if (!normalized || !cleanBirth) return null

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.rpc('check_registration_status', {
      p_reg_number: normalized,
      p_birth_date: cleanBirth,
    })
    if (error) throw error
    return data && data.length > 0 ? data[0] : null
  }

  const applicants = readLocal(KEYS.APPLICANTS, SEED_APPLICANTS)
  const found = applicants.find(
    (a) =>
      a.registration_number.toUpperCase() === normalized &&
      String(a.birth_date || '').trim() === cleanBirth
  )
  if (!found) return null

  return {
    registration_number: found.registration_number,
    full_name: found.full_name,
    jenjang: found.jenjang,
    jurusan: found.jurusan,
    boarding_option: found.boarding_option,
    status: found.status,
    admin_note: found.admin_note,
    created_at: found.created_at,
    missing_docs: Object.entries(found.documents || {})
      .filter(([, doc]) => !doc?.uploaded)
      .map(([key]) => key),
  }
}

/**
 * Alur perbaikan dokumen jika status = "Perlu Perbaikan" (sesuai Gambar 1 Bab 4.2)
 */
export async function resubmitApplicantDocuments(regNumber, updatedDocs) {
  const normalized = regNumber.trim().toUpperCase()

  if (isSupabaseConfigured) {
    const { error } = await supabase.rpc('resubmit_applicant_docs', {
      p_reg_number: normalized,
      p_documents: updatedDocs,
    })
    if (error) throw error
    return true
  }

  const applicants = readLocal(KEYS.APPLICANTS, SEED_APPLICANTS)
  const idx = applicants.findIndex(
    (a) => a.registration_number.toUpperCase() === normalized
  )
  if (idx === -1) throw new Error('Nomor pendaftaran tidak ditemukan.')

  applicants[idx].documents = {
    ...applicants[idx].documents,
    ...updatedDocs,
  }
  applicants[idx].status = 'Data Diterima'
  applicants[idx].admin_note =
    'Dokumen perbaikan telah diunggah oleh orang tua/calon murid. Menunggu pemeriksaan ulang staf TU.'
  writeLocal(KEYS.APPLICANTS, applicants)
  return true
}

function normalizeApplicantRow(row) {
  if (!row) return row
  if (row.academic_year) return row
  const yr = row.created_at ? new Date(row.created_at).getFullYear() : 2026
  const inferred = Number.isFinite(yr) ? `${yr + 1}/${yr + 2}` : DEFAULT_SITE_PROFILE.academicYear
  return { ...row, academic_year: inferred }
}

export async function fetchAllApplicants() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('applicants')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map(normalizeApplicantRow)
  }

  const applicants = readLocal(KEYS.APPLICANTS, SEED_APPLICANTS).map(normalizeApplicantRow)
  return [...applicants].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  )
}

export async function updateApplicantVerification(applicantId, status, adminNote) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('applicants')
      .update({ status, admin_note: adminNote })
      .eq('id', applicantId)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const applicants = readLocal(KEYS.APPLICANTS, SEED_APPLICANTS)
  const idx = applicants.findIndex((a) => a.id === applicantId)
  if (idx === -1) throw new Error('Data pendaftar tidak ditemukan.')

  applicants[idx].status = status
  applicants[idx].admin_note = adminNote
  writeLocal(KEYS.APPLICANTS, applicants)
  return applicants[idx]
}

// ---------- AUTH BERBASIS PERAN (TU vs Tim Publikasi — Bab 4.1) ----------
const DEMO_ACCOUNTS = [
  {
    email: 'tu@slanusra.sch.id',
    password: 'slanusra2026',
    name: 'Staf Tata Usaha SLA Nusra',
    role: 'tu',
  },
  {
    email: 'publikasi@slanusra.sch.id',
    password: 'slanusra2026',
    name: 'Koordinator Tim Publikasi',
    role: 'publikasi',
  },
]

export function getRememberedAdminEmail() {
  return localStorage.getItem(KEYS.REMEMBER_EMAIL) || ''
}

export async function getCurrentAdminSession() {
  if (isSupabaseConfigured) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return null
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', user.id)
      .single()
    if (!profile) return null
    return {
      email: user.email,
      name: profile.full_name,
      role: profile.role,
    }
  }

  try {
    const raw =
      localStorage.getItem(KEYS.SESSION) || sessionStorage.getItem(KEYS.SESSION)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export async function signInAdmin(email, password, rememberMe = true) {
  if (rememberMe) {
    localStorage.setItem(KEYS.REMEMBER_EMAIL, email.trim())
  } else {
    localStorage.removeItem(KEYS.REMEMBER_EMAIL)
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw new Error('Email atau kata sandi tidak sesuai.')
    const { data: profile, error: profError } = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', data.user.id)
      .single()
    if (profError || !profile) {
      await supabase.auth.signOut()
      throw new Error('Akun belum memiliki peran (TU / Publikasi) di tabel profiles.')
    }
    return {
      email: data.user.email,
      name: profile.full_name,
      role: profile.role,
    }
  }

  const matched = DEMO_ACCOUNTS.find(
    (acc) =>
      acc.email.toLowerCase() === email.trim().toLowerCase() &&
      acc.password === password
  )
  if (!matched) {
    throw new Error('Email atau kata sandi tidak sesuai.')
  }

  const session = {
    email: matched.email,
    name: matched.name,
    role: matched.role,
  }
  localStorage.removeItem(KEYS.SESSION)
  sessionStorage.removeItem(KEYS.SESSION)
  if (rememberMe) {
    localStorage.setItem(KEYS.SESSION, JSON.stringify(session))
  } else {
    sessionStorage.setItem(KEYS.SESSION, JSON.stringify(session))
  }
  return session
}

export async function signOutAdmin() {
  if (isSupabaseConfigured) {
    await supabase.auth.signOut()
    return
  }
  localStorage.removeItem(KEYS.SESSION)
  sessionStorage.removeItem(KEYS.SESSION)
}

// ---------- Profil & Info Sekolah Dinamis (Dikelola Tim Publikasi) ----------
export const DEFAULT_SITE_PROFILE = {
  academicYear: '2027/2028',
  studentCount: '397',
  smpStudents: '147',
  smaStudents: '138',
  smkStudents: '112',
  teacherCount: '33',
  staffCount: '9',
  phoneDisplay: '(0380) 8551154',
  whatsappNumber: '6281236689301',
  whatsappDisplay: '0812-3668-9301',
  email: 'info@slanusra.sch.id',
  vision:
    'Berkarakter seperti Yesus Kristus, berprestasi dalam ilmu pengetahuan dan teknologi serta mandiri.',
  mission:
    'Sekalipun sekolah SATAP, namun kami bertekad menyelenggarakan pendidikan secara profesional, inovatif dan selalu berupaya meningkatkan pelayanan dan kepuasan bagi peserta didik dan masyarakat.',
  leaders: [
    {
      role: 'Direktur SLA Nusra',
      name: 'Rudolf Manurung, MBA.',
      badge: 'Pimpinan Kampus',
    },
    {
      role: 'Kepala SMPS Advent Nusra',
      name: 'Allen Girald Taebenu, S.Pd., Gr.',
      badge: 'Jenjang SMP',
    },
    {
      role: 'Kepala SMAS Advent Nusra',
      name: 'Nelideo Rospahawu Thens, S.Pd., MA.Ed',
      badge: 'Jenjang SMA',
    },
    {
      role: 'Kepala SMKS Advent Nusra',
      name: 'Walkhot Silalahi, S.Pd., Gr., M.M',
      badge: 'Jenjang SMK',
    },
  ],
  campusLifePhotos: [
    {
      image: '/images/news-penjelajahan.webp',
      badge: 'Pembinaan Karakter',
      title: 'Kehidupan Asrama & Kebersamaan',
      desc: 'Melatih kemandirian, disiplin, kekompakan, dan kepemimpinan melalui pembinaan harian berasrama.',
    },
    {
      image: '/images/news-tka.webp',
      badge: 'Akademik & IT',
      title: 'Lab Komputer & Evaluasi Digital',
      desc: 'Ruang praktik komputer dan Chromebook untuk mendukung kesiapan akademik serta literasi digital siswa.',
    },
    {
      image: '/images/smk-kesehatan.jpg',
      badge: 'Kesehatan & Vokasi',
      title: 'UKS & Ruang Praktik Kejuruan',
      desc: 'Dukungan layanan kesehatan siswa serta ruang praktik vokasi yang melatih keterampilan siap kerja.',
    },
  ],
  facilities: [
    'Laboratorium IPA',
    'Laboratorium IT & Gedung Komputer',
    'Komputer & Chromebook',
    'Perpustakaan Sekolah',
    'Unit Kesehatan Sekolah (UKS)',
    'Aula Serbaguna & Panggung',
    'Lapangan Sepak Bola & Voli',
    'Lapangan Upacara & Tribun',
    'Area Hijau Kampus',
    'Keamanan 24/7 & CCTV',
  ],
  scholarships: [
    {
      title: 'Beasiswa Prestasi',
      desc: 'Diperuntukkan bagi calon murid maupun siswa aktif yang memiliki prestasi akademik atau non-akademik membanggakan.',
    },
    {
      title: 'Beasiswa Kebutuhan & Sponsor',
      desc: 'Program bantuan finansial bagi siswa yang membutuhkan dukungan biaya pendidikan, serta terbuka bagi individu atau lembaga sponsor.',
    },
  ],
}

function mergeSiteProfile(saved) {
  const base = clonePlain(DEFAULT_SITE_PROFILE)
  if (!saved || typeof saved !== 'object') return base
  const plainSaved = clonePlain(saved)
  return {
    ...base,
    ...plainSaved,
    leaders:
      Array.isArray(plainSaved.leaders) && plainSaved.leaders.length
        ? plainSaved.leaders
        : base.leaders,
    campusLifePhotos:
      Array.isArray(plainSaved.campusLifePhotos) && plainSaved.campusLifePhotos.length
        ? plainSaved.campusLifePhotos
        : base.campusLifePhotos,
    facilities: Array.isArray(plainSaved.facilities) ? plainSaved.facilities : base.facilities,
    scholarships: Array.isArray(plainSaved.scholarships)
      ? plainSaved.scholarships
      : base.scholarships,
  }
}

export async function fetchSiteProfile() {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('profile')
        .eq('id', 'main')
        .maybeSingle()
      if (!error && data?.profile) {
        const merged = mergeSiteProfile(data.profile)
        writeLocal(KEYS.SITE_PROFILE, merged)
        return merged
      }
    } catch {
      // fallback ke default jika tabel belum dibuat
    }
    return clonePlain(DEFAULT_SITE_PROFILE)
  }

  const saved = readLocal(KEYS.SITE_PROFILE, DEFAULT_SITE_PROFILE)
  return mergeSiteProfile(saved)
}

export async function saveSiteProfile(profile) {
  const cleaned = mergeSiteProfile(profile)

  if (isSupabaseConfigured) {
    const { error } = await supabase.from('site_settings').upsert(
      {
        id: 'main',
        profile: cleaned,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    if (error) throw error
    writeLocal(KEYS.SITE_PROFILE, cleaned)
    return cleaned
  }

  writeLocal(KEYS.SITE_PROFILE, cleaned)
  return cleaned
}
