<script setup>
import { inject, computed } from 'vue'
import { MapPin, Mail, Phone, MessageCircle, ExternalLink } from 'lucide-vue-next'
import { SCHOOL_INFO } from '../config/school'

const siteProfile = inject('siteProfile')

const telHref = computed(() => {
  const digits = String(siteProfile.value.phoneDisplay || '03808551154').replace(/\D/g, '')
  return `tel:+62${digits.replace(/^0/, '')}`
})

const waHref = computed(() => {
  const num = String(siteProfile.value.whatsappNumber || SCHOOL_INFO.whatsappNumber).replace(/\D/g, '')
  const msg = encodeURIComponent(
    `Halo Panitia PPDB SLA Nusra, saya ingin menanyakan informasi pendaftaran murid baru Tahun Ajaran ${siteProfile.value.academicYear}.`
  )
  return `https://wa.me/${num}?text=${msg}`
})
</script>

<template>
  <footer class="bg-navy-950 text-slate-300 mt-16 border-t border-navy-800">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
      <!-- Kolom 1: Identitas (5/12) -->
      <div class="md:col-span-5 space-y-3">
        <div class="flex items-center gap-3">
          <img
            src="/images/logo-sla-nusra.png"
            alt="Logo Resmi SLA Nusra"
            class="w-11 h-11 object-contain shrink-0"
          />
          <div class="leading-none">
            <div class="font-extrabold text-white text-lg tracking-tight">
              {{ SCHOOL_INFO.shortName }}
            </div>
            <div class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-amber-400 mt-1">
              {{ SCHOOL_INFO.motto }}
            </div>
          </div>
        </div>
        <p class="text-sm text-slate-400 leading-relaxed max-w-sm">
          {{ SCHOOL_INFO.fullName }}. Portal informasi sekolah berasrama dan pendaftaran murid baru online jenjang SMP, SMA, dan SMK, pelengkap sistem Smart School UNI.
        </p>
      </div>

      <!-- Kolom 2: Navigasi Cepat (3/12) -->
      <div class="md:col-span-3">
        <h3 class="text-xs font-bold uppercase tracking-wider text-white mb-4">
          Navigasi Cepat
        </h3>
        <ul class="space-y-2.5 text-sm">
          <li>
            <RouterLink to="/tentang" class="hover:text-amber-400 transition">
              Tentang Sekolah &amp; Asrama
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/jenjang/smp" class="hover:text-amber-400 transition">
              Profil SMP Advent Nusra
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/jenjang/sma" class="hover:text-amber-400 transition">
              Profil SMA Advent Nusra
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/jenjang/smk" class="hover:text-amber-400 transition">
              Profil SMK Advent Nusra
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/daftar" class="hover:text-amber-400 transition">
              Formulir Pendaftaran Online
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/cek-status" class="hover:text-amber-400 transition">
              Cek Status Pendaftaran
            </RouterLink>
          </li>
        </ul>
      </div>

      <!-- Kolom 3: Kontak & Lokasi Kampus (4/12) -->
      <div class="md:col-span-4 space-y-3">
        <h3 class="text-xs font-bold uppercase tracking-wider text-white mb-4">
          Kontak & Lokasi Kampus
        </h3>
        <p class="text-sm text-slate-400 flex items-start gap-2.5 leading-relaxed">
          <MapPin class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{{ SCHOOL_INFO.address }}</span>
        </p>
        <p class="text-sm text-slate-400 flex items-center gap-2.5">
          <Phone class="w-4 h-4 text-amber-400 shrink-0" />
          <a :href="telHref" class="hover:text-amber-300 transition">
            Telepon: {{ siteProfile.phoneDisplay }}
          </a>
        </p>
        <p class="text-sm text-slate-400 flex items-center gap-2.5">
          <MessageCircle class="w-4 h-4 text-emerald-400 shrink-0" />
          <a
            :href="waHref"
            target="_blank"
            rel="noopener noreferrer"
            class="hover:text-emerald-300 transition"
          >
            WhatsApp TU: {{ siteProfile.whatsappDisplay }}
          </a>
        </p>
        <p class="text-sm text-slate-400 flex items-center gap-2.5">
          <Mail class="w-4 h-4 text-amber-400 shrink-0" />
          <a
            :href="`mailto:${siteProfile.email}?subject=Informasi%20PPDB%20SLA%20Nusra`"
            class="hover:text-amber-300 transition"
          >
            {{ siteProfile.email }}
          </a>
        </p>
        <div class="pt-1">
          <a
            :href="SCHOOL_INFO.googleMapsUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 text-xs font-semibold bg-navy-800 hover:bg-navy-700 text-slate-200 px-3.5 py-2 rounded-lg transition"
          >
            <MapPin class="w-3.5 h-3.5 text-amber-400" />
            <span>Lihat Lokasi di Google Maps</span>
            <ExternalLink class="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>

    <div class="border-t border-navy-800/80 pt-4 pb-24 sm:pb-4 px-4 text-center text-xs text-slate-400">
      © {{ new Date().getFullYear() }} SLA Nusra Hub • Dikembangkan oleh Kelompok 4 Teknik Informatika, FTI Universitas Advent Indonesia (UNAI).
    </div>
  </footer>
</template>
