import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { getCurrentAdminSession } from '../services/dataService'

const TentangView = () => import('../views/TentangView.vue')
const JenjangView = () => import('../views/JenjangView.vue')
const RegisterView = () => import('../views/RegisterView.vue')
const CheckStatusView = () => import('../views/CheckStatusView.vue')
const AdminView = () => import('../views/AdminView.vue')
const AdminLoginView = () => import('../views/AdminLoginView.vue')

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: 'Beranda - SLA Nusra' },
  },
  {
    path: '/tentang',
    name: 'tentang',
    component: TentangView,
    meta: { title: 'Tentang Sekolah - SLA Nusra' },
  },
  {
    path: '/jenjang/:level?',
    name: 'jenjang',
    component: JenjangView,
    meta: { title: 'Program Jenjang - SLA Nusra' },
  },
  {
    path: '/daftar',
    name: 'daftar',
    component: RegisterView,
    meta: { title: 'Pendaftaran Murid Baru - SLA Nusra' },
  },
  {
    path: '/cek-status',
    name: 'cek-status',
    component: CheckStatusView,
    meta: { title: 'Cek Status Pendaftaran - SLA Nusra' },
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: AdminLoginView,
    meta: { title: 'Login Admin - SLA Nusra', isAdminLayout: true },
  },
  {
    path: '/admin',
    name: 'admin',
    component: AdminView,
    meta: { title: 'Panel Admin - SLA Nusra', isAdminLayout: true, requiresAdmin: true },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0, behavior: 'smooth' }
  },
})

router.beforeEach(async (to) => {
  if (to.meta?.requiresAdmin) {
    const session = await getCurrentAdminSession()
    if (!session) {
      return { name: 'admin-login' }
    }
  }
  if (to.name === 'admin-login') {
    const session = await getCurrentAdminSession()
    if (session) {
      return { name: 'admin' }
    }
  }
})

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = to.meta.title
  }
})

export default router
