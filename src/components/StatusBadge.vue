<script setup>
import { computed } from 'vue'
import { CheckCircle2, AlertTriangle, Clock } from 'lucide-vue-next'

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
})

const styleConfig = computed(() => {
  if (props.status === 'Terverifikasi') {
    return {
      cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: CheckCircle2,
      label: 'Terverifikasi',
    }
  }
  if (props.status === 'Perlu Perbaikan') {
    return {
      cls: 'bg-rose-100 text-rose-800 border-rose-200',
      icon: AlertTriangle,
      label: 'Perlu Perbaikan',
    }
  }
  return {
    cls: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Clock,
    label: 'Data Diterima',
  }
})
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap',
      styleConfig.cls,
    ]"
  >
    <component :is="styleConfig.icon" class="w-3.5 h-3.5" />
    <span>{{ styleConfig.label }}</span>
  </span>
</template>
