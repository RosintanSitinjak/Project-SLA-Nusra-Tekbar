<script setup>
import { inject, computed } from 'vue'
import { Award, Newspaper, Sparkles, WifiOff } from 'lucide-vue-next'

const props = defineProps({
  imageUrl: { type: String, default: '' },
  category: { type: String, default: 'Berita' },
  jenjang: { type: String, default: 'Umum' },
  theme: { type: String, default: 'navy' },
  title: { type: String, default: '' },
  isSample: { type: Boolean, default: false },
})

const dataSaver = inject('dataSaver')

const gradientMap = {
  navy: 'from-navy-900 via-navy-800 to-sky-700',
  teal: 'from-teal-700 via-teal-600 to-emerald-600',
  emerald: 'from-emerald-700 via-teal-700 to-navy-900',
  amber: 'from-amber-600 via-orange-600 to-navy-900',
  indigo: 'from-indigo-700 via-navy-800 to-sky-700',
  sky: 'from-sky-600 via-blue-700 to-navy-900',
}

const gradientClass = computed(() => gradientMap[props.theme] || gradientMap.navy)
const categoryIcon = computed(() => {
  if (props.category === 'Prestasi') return Award
  if (props.category === 'Kegiatan') return Sparkles
  return Newspaper
})
</script>

<template>
  <!-- Jika Mode Hemat Data (F6) aktif: tampilkan header teks ultra-ringan -->
  <div
    v-if="dataSaver"
    class="h-24 bg-slate-100 border-b border-slate-200 px-4 py-3 flex items-center justify-between"
  >
    <div class="flex items-center gap-2 text-slate-600 text-xs font-semibold">
      <WifiOff class="w-4 h-4 text-teal-600 shrink-0" />
      <span>Gambar disembunyikan (Mode Hemat Data)</span>
    </div>
    <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
      {{ jenjang }}
    </span>
  </div>

  <!-- Jika ada foto unggahan / foto kampus terkompresi -->
  <div v-else-if="imageUrl" class="relative h-44 bg-slate-200 overflow-hidden">
    <img
      :src="imageUrl"
      :alt="title"
      loading="lazy"
      decoding="async"
      class="w-full h-full object-cover group-hover:scale-105 transition duration-300"
    />
    <span
      class="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 text-navy-900 shadow-xs"
    >
      {{ category }} • {{ jenjang }}
    </span>
  </div>

  <!-- Ilustrasi vektor ultra-ringan (<1KB, selalu tampil cepat walau jaringan lemah) -->
  <div
    v-else
    :class="[
      'relative h-44 bg-gradient-to-br p-5 flex flex-col justify-between overflow-hidden text-white',
      gradientClass,
    ]"
  >
    <div
      class="absolute -right-8 -bottom-8 w-36 h-36 rounded-full bg-white/10 blur-xs pointer-events-none"
    ></div>
    <div class="flex items-center justify-between relative z-10">
      <span
        class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs"
      >
        {{ category }}
      </span>
      <span
        class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-400 text-slate-950"
      >
        {{ jenjang }}
      </span>
    </div>
    <div class="relative z-10 flex items-center gap-3">
      <div class="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
        <component :is="categoryIcon" class="w-6 h-6 text-amber-300" />
      </div>
      <div class="text-xs font-medium text-white/90 leading-snug line-clamp-2">
        SLA Nusra • Noelbaki, Kupang
      </div>
    </div>
  </div>
</template>
