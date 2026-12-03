<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Lock, ArrowLeft, Eye, EyeOff } from 'lucide-vue-next'
import { signInAdmin, getRememberedAdminEmail } from '../services/dataService'

const router = useRouter()

const loginForm = reactive({
  email: '',
  password: '',
  rememberMe: true,
})
const showPassword = ref(false)
const loginError = ref('')
const loggingIn = ref(false)

onMounted(() => {
  const savedEmail = getRememberedAdminEmail()
  if (savedEmail) {
    loginForm.email = savedEmail
    loginForm.rememberMe = true
  }
})

function handleEmailInput() {
  if (!loginForm.email.trim()) {
    loginForm.password = ''
  }
}

async function handleLogin() {
  loginError.value = ''
  loggingIn.value = true
  try {
    await signInAdmin(loginForm.email, loginForm.password, loginForm.rememberMe)
    router.replace('/admin')
  } catch (err) {
    loginError.value = err.message || 'Email atau kata sandi tidak sesuai.'
  } finally {
    loggingIn.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 flex flex-col items-center justify-center p-4">
    <div class="w-full max-w-md space-y-5">
      <!-- Kartu Login Murni dengan Ingat Saya & Dukungan Autofill Browser -->
      <div class="bg-white rounded-3xl shadow-2xl p-7 sm:p-9 space-y-6">
        <div class="text-center space-y-3">
          <img
            src="/images/logo-sla-nusra.png"
            alt="Logo Resmi SLA Nusra"
            class="w-16 h-16 mx-auto object-contain drop-shadow-xs"
          />
          <div>
            <h1 class="text-2xl font-extrabold text-navy-900">Login Admin</h1>
            <p class="text-xs sm:text-sm text-slate-500 mt-1">
              Portal Pengelola SLA Nusra Hub - khusus akun resmi <strong>Staf TU</strong> dan <strong>Tim Publikasi</strong>.
            </p>
          </div>
        </div>

        <form method="post" @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label for="admin-email" class="block text-xs font-bold text-slate-700 mb-1.5">
              Email
            </label>
            <input
              id="admin-email"
              name="email"
              v-model="loginForm.email"
              @input="handleEmailInput"
              type="email"
              required
              autocomplete="username"
              placeholder="nama@slanusra.sch.id"
              class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none"
            />
          </div>

          <div>
            <label for="admin-password" class="block text-xs font-bold text-slate-700 mb-1.5">
              Kata sandi
            </label>
            <div class="relative">
              <input
                id="admin-password"
                name="password"
                v-model="loginForm.password"
                :type="showPassword ? 'text' : 'password'"
                required
                autocomplete="current-password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-slate-300 pl-4 pr-11 py-3 text-sm focus:border-navy-900 focus:ring-2 focus:ring-navy-900/15 outline-none"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900 p-1 cursor-pointer"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'"
              >
                <EyeOff v-if="showPassword" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Checkbox Ingat Saya -->
          <div class="flex items-center justify-between pt-0.5">
            <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
              <input
                v-model="loginForm.rememberMe"
                type="checkbox"
                class="w-4 h-4 rounded border-slate-300 accent-navy-900 cursor-pointer"
              />
              <span>Ingat saya di perangkat ini</span>
            </label>
          </div>

          <p v-if="loginError" class="text-xs text-rose-600 font-semibold">
            {{ loginError }}
          </p>

          <button
            type="submit"
            :disabled="loggingIn"
            class="w-full bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-xl shadow-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Lock class="w-4 h-4" />
            <span>{{ loggingIn ? 'Memeriksa Akun...' : 'Masuk' }}</span>
          </button>
        </form>
      </div>

      <!-- Link kembali ke situs publik -->
      <div class="text-center">
        <RouterLink
          to="/"
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>Kembali ke Website Publik SLA Nusra Hub</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
