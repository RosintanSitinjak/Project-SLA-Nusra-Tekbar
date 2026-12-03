<script setup>
import { ref, inject } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, X, Wifi, ArrowRight, PlayCircle } from 'lucide-vue-next'
import { SCHOOL_INFO } from '../config/school'

const route = useRoute()
const mobileOpen = ref(false)
const dataSaver = inject('dataSaver')
const toggleDataSaver = inject('toggleDataSaver')
const openTutorial = inject('openTutorial')

const navLinks = [
  { name: 'Beranda', to: '/' },
  { name: 'Tentang', to: '/tentang' },
  { name: 'Program Jenjang', to: '/jenjang/smk' },
  { name: 'Cara Daftar', action: 'tutorial' },
  { name: 'Cek Status', to: '/cek-status' },
]

function isActive(path) {
  if (!path) return false
  if (path === '/') return route.path === '/'
  if (path.startsWith('/jenjang')) return route.path.startsWith('/jenjang')
  return route.path.startsWith(path)
}

function handleOpenTutorial() {
  mobileOpen.value = false
  openTutorial?.('steps')
}
</script>

<template>
  <header class="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/70">
    <div class="max-w-6xl mx-auto px-3 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-6">
      <!-- Brand (Logo bersih transparan + Motto Resmi SLA Nusra) -->
      <RouterLink to="/" class="flex items-center gap-2 sm:gap-3 group min-w-0">
        <img
          src="/images/logo-sla-nusra.png"
          alt="Logo Resmi SLA Nusra"
          class="w-9 h-9 sm:w-11 sm:h-11 object-contain shrink-0"
        />
        <div class="leading-none min-w-0">
          <div class="font-extrabold text-navy-900 text-[15px] sm:text-[18px] tracking-tight truncate">
            {{ SCHOOL_INFO.shortName }}
          </div>
          <p class="text-[8.5px] sm:text-[10px] font-extrabold uppercase tracking-[0.1em] sm:tracking-[0.18em] text-amber-600 mt-1 truncate">
            {{ SCHOOL_INFO.motto }}
          </p>
        </div>
      </RouterLink>

      <!-- Desktop Navigation (Lega & Minimalis) -->
      <nav class="hidden md:flex items-center gap-1 lg:gap-1.5">
        <template v-for="link in navLinks" :key="link.name">
          <button
            v-if="link.action === 'tutorial'"
            type="button"
            @click="handleOpenTutorial"
            class="inline-flex items-center gap-1.5 px-3 lg:px-3.5 py-2 rounded-full text-sm font-semibold text-slate-600 hover:text-navy-900 hover:bg-slate-100/80 transition whitespace-nowrap cursor-pointer"
          >
            <PlayCircle class="w-4 h-4 text-amber-500 shrink-0" />
            <span>{{ link.name }}</span>
          </button>
          <RouterLink
            v-else
            :to="link.to"
            :class="[
              'px-3 lg:px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition',
              isActive(link.to)
                ? 'bg-navy-900/8 text-navy-900'
                : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100/80',
            ]"
          >
            {{ link.name }}
          </RouterLink>
        </template>
      </nav>

      <!-- Right Actions -->
      <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <!-- Toggle Mode Hemat Data (F6) -->
        <button
          type="button"
          @click="toggleDataSaver"
          :title="dataSaver ? 'Matikan Mode Hemat Data' : 'Aktifkan Mode Hemat Data untuk jaringan lemah'"
          :class="[
            'inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs font-semibold border transition cursor-pointer',
            dataSaver
              ? 'bg-teal-50 text-teal-800 border-teal-300'
              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50',
          ]"
        >
          <Wifi class="w-3.5 h-3.5" />
          <span class="hidden lg:inline">{{ dataSaver ? 'Hemat Data: ON' : 'Hemat Data' }}</span>
        </button>

        <!-- Primary CTA -->
        <RouterLink
          to="/daftar"
          class="hidden sm:inline-flex items-center gap-1.5 bg-navy-900 hover:bg-navy-800 text-white font-bold text-sm px-4 py-2.5 rounded-full shadow-xs transition"
        >
          <span>Daftar PPDB</span>
          <ArrowRight class="w-3.5 h-3.5 text-amber-400" />
        </RouterLink>

        <!-- Mobile Menu Button -->
        <button
          type="button"
          @click="mobileOpen = !mobileOpen"
          class="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <X v-if="mobileOpen" class="w-6 h-6" />
          <Menu v-else class="w-6 h-6" />
        </button>
      </div>
    </div>

    <!-- Mobile Dropdown -->
    <div
      v-if="mobileOpen"
      class="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-4 space-y-1.5 shadow-lg"
    >
      <template v-for="link in navLinks" :key="link.name">
        <button
          v-if="link.action === 'tutorial'"
          type="button"
          @click="handleOpenTutorial"
          class="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 text-left cursor-pointer"
        >
          <PlayCircle class="w-4 h-4 text-amber-500" />
          <span>{{ link.name }} (Panduan &amp; Video)</span>
        </button>
        <RouterLink
          v-else
          :to="link.to"
          @click="mobileOpen = false"
          :class="[
            'block px-4 py-2.5 rounded-xl text-sm font-semibold',
            isActive(link.to)
              ? 'bg-navy-900/10 text-navy-900'
              : 'text-slate-700 hover:bg-slate-100',
          ]"
        >
          {{ link.name }}
        </RouterLink>
      </template>

      <div class="pt-2 flex flex-col gap-2">
        <RouterLink
          to="/daftar"
          @click="mobileOpen = false"
          class="w-full inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm px-4 py-2.5 rounded-xl"
        >
          <span>Daftar Murid Baru Sekarang</span>
          <ArrowRight class="w-4 h-4" />
        </RouterLink>
      </div>
    </div>
  </header>
</template>
