import { createRouter, createWebHashHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import { closeTopDialog } from '../composables/useDialog.js'
import { useLogin } from '../composables/useLogin.js'
import { useAuthStore } from '../stores/auth.js'
import { installPageTransition } from '../utils/pageTransition.js'
import { installStaleTab } from '../utils/staleTab.js'

const requiresAuth = true

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/search', name: 'search', component: () => import('../pages/SearchCourses.vue'), meta: { title: '探索課程' } },
  { path: '/course/:id', name: 'courseDetail', component: () => import('../pages/CourseDetail.vue'), meta: { title: '課程內容' } },
  { path: '/course/:id/player', name: 'coursePlayer', component: () => import('../pages/CoursePlayer.vue'), meta: { title: '上課' } },
  { path: '/course/:id/quiz', name: 'courseQuiz', component: () => import('../pages/CourseQuiz.vue'), meta: { title: '結業測驗', requiresAuth } },
  { path: '/course/:id/certificate', name: 'certificate', component: () => import('../pages/Certificate.vue'), meta: { title: '完課證書', requiresAuth } },
  { path: '/instructors', name: 'instructors', component: () => import('../pages/Instructors.vue'), meta: { title: '講師' } },
  { path: '/instructors/:id', name: 'instructor', component: () => import('../pages/InstructorDetail.vue'), meta: { title: '講師' } },
  { path: '/portfolio', name: 'portfolio', component: () => import('../pages/Portfolio.vue'), meta: { title: '作品集', requiresAuth } },
  { path: '/checkout', name: 'checkout', component: () => import('../pages/Checkout.vue'), meta: { title: '結帳' } },
  {
    path: '/dashboard',
    component: () => import('../pages/Dashboard.vue'),
    meta: { requiresAuth },
    children: [
      { path: '', redirect: { name: 'schedule' } },
      { path: 'schedule', name: 'schedule', component: () => import('../pages/Schedule.vue'), meta: { title: '我的課表' } },
      { path: 'my-courses', name: 'myCourses', component: () => import('../pages/MyCourses.vue'), meta: { title: '已購課程' } },
      { path: '/all-notes', name: 'allNotes', component: () => import('../pages/AllNotes.vue'), meta: { title: '筆記總覽' } },
      { path: 'skills', name: 'skillMetrics', component: () => import('../pages/dashboard/SkillMetrics.vue'), meta: { title: '能力指標' } },
      { path: 'achievements', name: 'achievements', component: () => import('../pages/Achievements.vue'), meta: { title: '成就背包' } },
      { path: 'settings', name: 'settings', component: () => import('../pages/dashboard/Settings.vue'), meta: { title: '帳號設定' } }
    ]
  },
  { path: '/info/:slug', name: 'info', component: () => import('../pages/Info.vue'), meta: { title: '說明' } },
  { path: '/:path(.*)*', name: 'notFound', component: () => import('../pages/NotFound.vue'), meta: { title: '找不到頁面' } }
]

const history = createWebHashHistory()
const router = createRouter({
  history,
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    /* 帶 # 的網址由頁面自己捲到指定的區塊 */
    if (to.hash) return false
    /* 同一頁只換網址參數（分頁、篩選）時不捲動 */
    if (to.path === from.path && to.name !== 'coursePlayer') return false
    return { top: 0 }
  }
})

/* 手機習慣用上一頁關視窗：有視窗開著時只關視窗，不離開這一頁 */
let goingBack = false
history.listen((to, from, info) => { goingBack = info.direction === 'back' })
router.beforeEach(() => {
  const back = goingBack
  goingBack = false
  return !(back && closeTopDialog())
})

/* 需要登入的頁面：先開登入視窗，登入後自動前往原本的目的地 */
router.beforeEach((to, from) => {
  if (!to.meta.requiresAuth || useAuthStore().isLoggedIn) return true
  useLogin().openLogin({ message: `登入後即可使用「${to.meta.title}」`, onSuccess: () => router.push(to.fullPath) })
  return from.matched.length ? false : { name: 'home' }
})

installPageTransition(router)
installStaleTab(router)

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title}｜學易點` : '學易點｜找出你下一步該學什麼'
})

export default router
