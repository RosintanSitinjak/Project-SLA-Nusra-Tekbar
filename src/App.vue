<script setup>
import { ref, provide, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import Navbar from './components/Navbar.vue'
import Footer from './components/Footer.vue'
import WhatsAppButton from './components/WhatsAppButton.vue'
import TutorialModal from './components/TutorialModal.vue'
import {
  getDataSaverPreference,
  setDataSaverPreference,
  DEFAULT_SITE_PROFILE,
  fetchSiteProfile,
} from './services/dataService'

const route = useRoute()
const isAdminLayout = computed(() => Boolean(route.meta?.isAdminLayout))
const dataSaver = ref(getDataSaverPreference())
const tutorialOpen = ref(false)
const tutorialTab = ref('steps')
const siteProfile = ref(JSON.parse(JSON.stringify(DEFAULT_SITE_PROFILE)))

function toggleDataSaver() {
  dataSaver.value = !dataSaver.value
  setDataSaverPreference(dataSaver.value)
}

function openTutorial(tab = 'steps') {
  tutorialTab.value = tab
  tutorialOpen.value = true
}

async function refreshSiteProfile() {
  siteProfile.value = await fetchSiteProfile()
}

onMounted(() => {
  refreshSiteProfile()
})

provide('dataSaver', dataSaver)
provide('toggleDataSaver', toggleDataSaver)
provide('openTutorial', openTutorial)
provide('siteProfile', siteProfile)
provide('refreshSiteProfile', refreshSiteProfile)
</script>

<template>
  <!-- Mode Belakang Layar (/admin/login & /admin): Tanpa Navbar, Footer & Tombol WA Publik -->
  <div v-if="isAdminLayout" class="min-h-screen bg-slate-100 text-slate-800">
    <RouterView />
  </div>

  <!-- Mode Website Publik -->
  <div v-else class="min-h-screen w-full overflow-x-clip flex flex-col bg-slate-50 text-slate-800">
    <!-- Banner kecil saat Mode Hemat Data (F6) aktif -->
    <div
      v-if="dataSaver"
      class="bg-teal-700 text-white text-xs sm:text-sm py-1.5 px-4 text-center flex items-center justify-center gap-2"
    >
      <span class="inline-block w-2 h-2 rounded-full bg-amber-300 animate-pulse"></span>
      <span>
        <strong>Mode Hemat Data Aktif:</strong> Foto & media berat disembunyikan agar halaman ringan di jaringan terbatas.
      </span>
      <button
        type="button"
        @click="toggleDataSaver"
        class="underline font-semibold hover:text-amber-200 ml-1 cursor-pointer"
      >
        Matikan
      </button>
    </div>

    <Navbar />

    <main class="flex-1 w-full min-w-0">
      <RouterView />
    </main>

    <Footer />
    <WhatsAppButton />
    <TutorialModal
      :open="tutorialOpen"
      :initial-tab="tutorialTab"
      :hide-register-cta="route.path === '/daftar'"
      @close="tutorialOpen = false"
    />
  </div>
</template>
