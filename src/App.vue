<script setup>
import { defineAsyncComponent, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import FloatingCart from './components/common/FloatingCart.vue'
import LoginModal from './components/common/LoginModal.vue'
import ModalHost from './components/common/ModalHost.vue'
import ToastHost from './components/common/ToastHost.vue'
import PrefsDialog from './components/search/PrefsDialog.vue'
import PrereqModal from './components/search/PrereqModal.vue'
import { useAddCourse } from './composables/useAddCourse.js'
import { useAuth } from './composables/useAuth.js'
import { useCompare } from './composables/useCompare.js'
import { useDiagnosis } from './composables/useDiagnosis.js'
import { useLogin } from './composables/useLogin.js'
import { usePrefsDialog } from './composables/usePrefsDialog.js'
import { useToast } from './composables/useToast.js'
import { unsaved } from './stores/persist.js'
import { useRewardsStore } from './stores/rewards.js'
import { useSyncStore } from './stores/sync.js'
import { features } from './utils/features.js'
import { restoreFocus } from './utils/focus.js'
import { canTransition } from './utils/pageTransition.js'

const CompareDialog = defineAsyncComponent(() => import('./components/search/CompareDialog.vue'))
/* 題庫比較大，打開程度測驗時才載入 */
const LevelTestDialog = defineAsyncComponent(() => import('./components/search/LevelTestDialog.vue'))

const router = useRouter()
/* 瀏覽器支援 View Transition 時由 pageTransition.js 換頁，否則用一般的淡入 */
const native = canTransition()
const { isLoggedIn, userId, cloudId } = useAuth()
const { loginRequest } = useLogin()
const { pending: prereqCourse } = useAddCourse()
const { prefsRequest } = usePrefsDialog()
const { levelTest } = useDiagnosis()
const { compareRequest, closeCompare } = useCompare()
const { toast, dismissGroup } = useToast()
const rewards = useRewardsStore()
const sync = useSyncStore()
if (features.accounts) sync.start()

/* 解鎖新成就時開始計算折價券效期並通知；剛登入時補記的不通知 */
watch([userId, () => rewards.unlockedNames.join()], async ([id], [prevId]) => {
  if (!isLoggedIn.value) return
  const names = rewards.sync()
  if (id !== prevId || !names.length) return
  await nextTick()
  toast(`解鎖成就：${names.join('、')}`, {
    type: 'award', action: '查看獎勵', to: { name: 'achievements' }
  })
}, { immediate: true })

/* 傳不到雲端時說一聲：東西還在，不用重做 */
watch(() => sync.status, (now, before) => {
  if (now === 'offline' && sync.waiting) toast('目前連不上伺服器，紀錄先存在這台裝置，連上後會自動補傳', { type: 'info', group: 'sync', duration: 6000 })
  if (before === 'offline' && now === 'synced') dismissGroup('sync')
})

/* 存不進瀏覽器時提醒一次，不要等到重新整理才發現紀錄不見了；雲端帳號的紀錄不靠瀏覽器保存 */
watch(() => unsaved.size, (n, before = 0) => {
  if (n > before && !cloudId.value) toast('這個瀏覽器目前存不了資料，關掉分頁後新的紀錄會消失', { type: 'error', group: 'storage', duration: 8000 })
}, { immediate: true })

/* 先修提醒、選課條件、程度測驗與課程比較是針對當下那一頁開的，換頁就收起來 */
watch(() => router.currentRoute.value.path, () => {
  prereqCourse.value = null
  prefsRequest.value = null
  levelTest.value = null
  closeCompare()
})

/* 換頁動畫結束後，把焦點接到新畫面 */
watch(() => router.currentRoute.value.fullPath, () => setTimeout(restoreFocus, 420))

/* 在需要登入的頁面登出（包含從其他分頁登出）時，回到首頁 */
watch(isLoggedIn, (on) => {
  if (!on && router.currentRoute.value.meta.requiresAuth) router.push({ name: 'home' })
})
</script>

<template>
  <router-view v-slot="{ Component, route }">
    <component :is="Component" v-if="native" :key="route.matched[0]?.path" />
    <Transition v-else name="page" mode="out-in">
      <component :is="Component" :key="route.matched[0]?.path" />
    </Transition>
  </router-view>
  <FloatingCart />
  <ToastHost />
  <ModalHost><LoginModal v-if="loginRequest" /></ModalHost>
  <ModalHost><CompareDialog v-if="compareRequest" :key="compareRequest.title" /></ModalHost>
  <ModalHost><PrereqModal v-if="prereqCourse" /></ModalHost>
  <ModalHost><PrefsDialog v-if="prefsRequest" /></ModalHost>
  <ModalHost><LevelTestDialog v-if="levelTest" /></ModalHost>
</template>
