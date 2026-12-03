<script setup>
import { inject, computed } from 'vue'
import { MessageCircle, PlayCircle } from 'lucide-vue-next'
import { buildWhatsAppUrl } from '../config/school'

const siteProfile = inject('siteProfile', null)
const openTutorial = inject('openTutorial', null)

const waUrl = computed(() =>
  buildWhatsAppUrl(
    undefined,
    siteProfile?.value?.whatsappNumber,
    siteProfile?.value?.academicYear
  )
)

function handleOpenVideoTutorial() {
  openTutorial?.('video')
}
</script>

<template>
  <div class="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 flex flex-col items-end gap-1.5 sm:gap-2">
    <!-- Tombol Melayang Video Tutorial (buka langsung ke tab Video) -->
    <button
      type="button"
      @click="handleOpenVideoTutorial"
      aria-label="Buka Video Tutorial Cara Daftar PPDB"
      class="inline-flex items-center gap-1.5 sm:gap-2 bg-navy-900 hover:bg-navy-800 text-white border border-amber-400/40 font-bold text-[11px] sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-full shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5 cursor-pointer"
    >
      <PlayCircle class="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
      <span class="sm:hidden">Tutorial</span>
      <span class="hidden sm:inline">Video Tutorial</span>
    </button>

    <!-- Tombol Melayang Bantuan WhatsApp TU -->
    <a
      :href="waUrl"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Bantuan Pendaftaran via WhatsApp"
      class="inline-flex items-center gap-1.5 sm:gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2.5 rounded-full shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5"
    >
      <MessageCircle class="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
      <span class="sm:hidden">WhatsApp</span>
      <span class="hidden sm:inline">Bantuan WhatsApp</span>
    </a>
  </div>
</template>
