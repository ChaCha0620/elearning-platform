<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CatArt from '../../components/common/CatArt.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import CourseArt from '../../components/common/CourseArt.vue'
import ModalHost from '../../components/common/ModalHost.vue'
import UserAvatar from '../../components/common/UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useBusy } from '../../composables/useBusy.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { useToast } from '../../composables/useToast.js'
import { getCourse } from '../../data/courses.js'
import { useAuthStore } from '../../stores/auth.js'
import { applyBackup, createBackup, readBackup, resetRecords } from '../../stores/backup.js'
import { REFUND_DAYS, REFUND_PROGRESS, paymentMethods, useOrdersStore } from '../../stores/orders.js'
import { AVATAR_COLORS, useProfileStore } from '../../stores/profile.js'
import { deleteAccount } from '../../stores/session.js'
import { useSyncStore } from '../../stores/sync.js'
import { NAME_MAX, PASSWORD_MAX, PASSWORD_MIN } from '../../utils/accountRules.js'
import { api } from '../../utils/api.js'
import { features } from '../../utils/features.js'
import { describePrefs, hasPrefs } from '../../utils/fit.js'
import { downloadFile, formatDate, money } from '../../utils/format.js'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { account, isDemo, cloudId } = useAuth()
const { toast } = useToast()
const { busy, run } = useBusy()
const profile = useProfileStore()
const orders = useOrdersStore()
const sync = useSyncStore()

const name = ref('')
watch(() => account.value?.name, (value) => { if (value) name.value = value }, { immediate: true })
const rename = () => run(async () => {
  await auth.rename(name.value)
  toast('暱稱已更新')
})

const pwd = reactive({ current: '', next: '', confirm: '' })
const pwdError = ref('')
watch(pwd, () => { pwdError.value = '' })
const changePassword = () => run(async () => {
  if (pwd.next !== pwd.confirm) throw new Error('兩次輸入的新密碼不一致')
  const signedOut = await auth.changePassword(pwd.current, pwd.next)
  Object.assign(pwd, { current: '', next: '', confirm: '' })
  others.value = 0
  toast(signedOut ? '密碼已更新，其他裝置要用新密碼重新登入' : '密碼已更新')
}, (e) => { pwdError.value = e.message })

/* ── 雲端帳號：其他登入中的裝置、同步狀態 ── */
const others = ref(0)
onMounted(async () => { if (cloudId.value) others.value = (await api('/auth/sessions').catch(() => null))?.others ?? 0 })
const signOutOthers = () => run(async () => {
  const { signedOut } = await api('/auth/sessions/end', { method: 'POST' })
  others.value = 0
  toast(`其他 ${signedOut} 個地方都登出了`)
})
const syncState = computed(() => ({
  synced: { icon: 'check', class: 'bg-ok-soft text-ok', text: '紀錄都已經存到你的帳號' },
  busy: { icon: 'circle-notch', class: 'bg-brand-soft text-brand animate-spin', text: '正在同步...' },
  offline: { icon: 'warning-fill', class: 'bg-warn-soft text-warn', text: `目前連不上伺服器，還有 ${sync.waiting} 項紀錄先存在這台裝置` },
  problem: { icon: 'warning-fill', class: 'bg-warn-soft text-warn', text: sync.problem }
}[sync.status]))

/* ── 備份與還原 ── */
async function exportData() {
  if (cloudId.value) await sync.syncNow() // 別的裝置剛改過的也要在備份裡
  downloadFile('學易點-我的資料.json', createBackup(account.value), 'application/json')
  toast('已下載你的資料')
}
const backup = ref(null)
async function pickBackup(e) {
  const [file] = e.target.files
  e.target.value = '' // 同一個檔案可以再選一次
  if (!file) return
  try {
    backup.value = readBackup(await file.text())
  } catch (error) {
    toast(error.message, { type: 'error', group: 'records', duration: 5000 })
  }
}
const backupText = computed(() => {
  const { exportedAt, state: { learning, notes, orders: { list } } } = backup.value
  return {
    title: '用這份備份取代目前的紀錄？',
    body: `${formatDate(exportedAt)} 下載的備份：${learning.enrolledIds.length} 門課程、${notes.items.length} 則筆記、${list.length} 筆訂單。目前帳號裡的紀錄會整份換掉。`,
    action: '還原備份', tone: 'warn'
  }
})
function restoreBackup() {
  const undo = applyBackup(backup.value.state)
  backup.value = null
  recordsToast('已還原備份', undo)
}
const recordsToast = (message, undo) => toast(message, { group: 'records', action: '復原', onAction: undo, duration: 10_000 })

const { openPrefs, clearPrefs } = usePrefsDialog()
const known = computed(() => profile.known.map(getCourse).filter(Boolean))

/* ── 訂單與退課 ── */
const openOrder = ref(null)
const paymentLabel = (value) => paymentMethods.find((m) => m.value === value)?.label
const refunded = (o) => o.items.reduce((s, i) => s + (i.refund || 0), 0)
const totalSpent = computed(() => orders.list.reduce((s, o) => s + o.total - refunded(o), 0))
const deadline = (o) => formatDate(Date.parse(o.createdAt) + REFUND_DAYS * 86400000)

const refunding = ref(null)
const refundText = computed(() => {
  const { order, item } = refunding.value
  return {
    title: `退掉「${getCourse(item.id).title}」？`,
    body: `會退回 ${money(orders.refundAmount(order, item))}。這門課的進度與作業會清除，課表上的時段也會拿掉，筆記會保留。`,
    action: '確認退課'
  }
})
function confirmRefund() {
  const { order, item } = refunding.value
  refunding.value = null
  const amount = orders.refund(order.id, item.id)
  toast(amount == null ? '這門課已經不能退了' : `已退課，退回 ${money(amount)}`, amount == null ? { type: 'error' } : {})
}

/* 從結帳完成頁過來時，直接打開最近一筆訂單 */
const ordersRoot = ref(null)
onMounted(() => {
  if (route.hash !== '#orders') return
  openOrder.value = orders.list[0]?.id
  nextTick(() => ordersRoot.value.scrollIntoView())
})

const confirming = ref('')
/* 刪除雲端帳號要再輸入一次密碼 */
const deletePassword = ref('')
const deleteError = ref('')
const needPassword = computed(() => confirming.value === 'delete' && Boolean(cloudId.value))
watch(confirming, () => { deletePassword.value = deleteError.value = '' })
const confirmText = computed(() => ({
  reset: isDemo.value
    ? { title: '重設示範資料？', body: '課程進度、筆記、課表、成就、訂單與購物車都會回到一開始的樣子，10 秒內可以復原。', action: '重設' }
    : { title: '清除所有學習紀錄？', body: '課程進度、筆記、課表、成就、訂單與購物車都會清除，10 秒內可以復原。', action: '清除紀錄' },
  delete: { title: '刪除這個帳號？', body: `帳號、所有學習紀錄${cloudId.value ? '，還有你的提問、回覆與評價，都會永久刪除' : '會從這個瀏覽器移除'}，無法復原。`, action: '刪除帳號' }
}))
function onConfirm() {
  if (confirming.value === 'reset') {
    confirming.value = ''
    return recordsToast(isDemo.value ? '示範資料已重設' : '學習紀錄已清除', resetRecords())
  }
  run(async () => {
    await deleteAccount(deletePassword.value, () => router.push({ name: 'home' }))
    toast('帳號已刪除')
  }, (e) => { deleteError.value = e.message })
}
</script>

<template>
  <div class="grid grid-cols-1 gap-6">
    <header>
      <h1 class="page-title">帳號設定</h1>
      <p class="page-desc">個人資料、選課條件與訂單紀錄</p>
    </header>

    <section class="panel">
      <h2 class="panel-title">個人資料</h2>
      <div class="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div class="grid content-start justify-items-center gap-4">
          <UserAvatar :size="112" />
          <div class="flex gap-1.5" role="radiogroup" aria-label="頭像顏色">
            <button v-for="(c, i) in AVATAR_COLORS" :key="c" type="button" role="radio" :aria-checked="profile.avatarColor === c" :aria-label="`頭像顏色 ${i + 1}`"
              class="grid size-8 place-items-center rounded-full text-[14px] text-white transition-transform duration-300 ease-(--ease-spring) hover:scale-115" :class="profile.avatarColor === c && 'scale-115'" :style="{ backgroundColor: c }" @click="profile.avatarColor = c"><AppIcon v-if="profile.avatarColor === c" name="check" /></button>
          </div>
        </div>
        <div>
          <form class="flex max-w-[480px] items-end gap-3" @submit.prevent="rename">
            <label class="min-w-0 flex-1 text-[15px] font-semibold text-ink">暱稱
              <input v-model="name" :maxlength="NAME_MAX" class="field mt-1.5 font-normal" />
            </label>
            <button class="btn btn-primary mb-1" :disabled="name.trim() === account?.name || busy">儲存</button>
          </form>
          <p class="mt-5 text-[15px] font-semibold text-ink">登入帳號</p>
          <p class="mt-0.5 break-all text-[16px] text-body">{{ account?.email }}<template v-if="isDemo && features.accounts">（示範帳號，紀錄只在這個瀏覽器）</template></p>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2 class="panel-title">選課條件</h2>
      <p class="mt-1 text-[15px] text-body">全站的適配度都照這些條件計算，隨時可以改。</p>
      <div class="mt-5 rounded-[20px] bg-page p-4 md:p-6">
        <div class="flex items-baseline justify-between gap-4">
          <label for="weekly" class="text-[15px] font-semibold text-ink">每週學習目標</label>
          <span class="font-display text-ink"><span class="text-[30px] leading-none">{{ profile.weeklyGoal }}</span> 小時</span>
        </div>
        <input id="weekly" type="range" min="0.5" max="30" step="0.5" :value="profile.weeklyGoal" class="range mt-3" :style="{ '--p': ((profile.weeklyGoal - 0.5) / 29.5) * 100 + '%' }" @input="profile.setWeeklyHours(Number($event.target.value))" />
      </div>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[20px] bg-page p-4 md:p-6">
        <div class="min-w-0 flex-1 basis-[260px]">
          <p class="text-[15px] font-semibold text-ink">想學的方向與程度</p>
          <ul v-if="hasPrefs(profile.prefs)" class="mt-2 flex flex-wrap gap-2"><li v-for="t in describePrefs(profile.prefs)" :key="t" class="rounded-full bg-white px-3.5 py-2 text-[15px] leading-none text-ink">{{ t }}</li></ul>
          <p v-else class="mt-0.5 text-[15px] text-body">還沒設定想學的方向與程度</p>
        </div>
        <span class="flex gap-2">
          <button type="button" class="btn btn-sm" :class="!hasPrefs(profile.prefs) && 'btn-primary'" @click="openPrefs()">{{ hasPrefs(profile.prefs) ? '修改' : '設定條件' }}</button>
          <button v-if="hasPrefs(profile.prefs)" type="button" class="btn btn-ghost btn-sm" @click="clearPrefs">清除</button>
        </span>
      </div>
      <template v-if="known.length">
        <h3 class="mt-6 text-[15px] font-semibold text-ink">標記為「我已經會了」的課</h3>
        <TransitionGroup name="list" tag="ul" class="relative mt-2 flex flex-wrap gap-2">
          <li v-for="c in known" :key="c.id" class="flex items-center rounded-full bg-ok-soft pl-4 text-[15px] text-ink">{{ c.title }}
            <button type="button" :aria-label="`取消「${c.title}」的標記`" class="grid size-10 place-items-center rounded-full text-ok hover:text-bad" @click="profile.toggleKnown(c.id)"><AppIcon name="x" /></button>
          </li>
        </TransitionGroup>
      </template>
    </section>

    <section ref="ordersRoot" class="panel">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 class="panel-title">訂單紀錄</h2>
        <span v-if="orders.list.length" class="text-[15px] text-body">共 {{ orders.list.length }} 筆，{{ money(totalSpent) }}</span>
      </div>
      <div v-if="!orders.list.length" class="pb-6 text-center">
        <CatArt pose="gasp" class="mx-auto mb-3 w-[180px]" />
        <p class="text-[16px] text-body">還沒有訂單</p>
      </div>
      <ul v-else class="mt-4 grid gap-3">
        <li v-for="o in orders.list" :key="o.id" class="overflow-hidden rounded-[22px] bg-page">
          <button type="button" class="flex w-full items-center gap-4 p-3 pr-5 text-left transition-colors hover:bg-sunken" :aria-expanded="openOrder === o.id" @click="openOrder = openOrder === o.id ? null : o.id">
            <!-- 最多疊三張封面 -->
            <span class="flex shrink-0" aria-hidden="true"><CourseArt v-for="(i, n) in o.items.slice(0, 3)" :key="i.id" :course="getCourse(i.id)" kind="thumb" class="h-14 w-[74px] rounded-[14px] ring-3 ring-page max-sm:w-14" :class="n && '-ml-10 max-sm:hidden'" :style="{ zIndex: 3 - n }" /></span>
            <span class="min-w-0 flex-1"><b class="block whitespace-nowrap font-display text-[16px] font-normal text-ink">{{ o.id }}</b><span class="block text-[14px] leading-[1.5] text-mute">{{ formatDate(o.createdAt) }}・{{ o.items.length }} 門課程<span class="max-sm:hidden">・{{ paymentLabel(o.payment) }}</span></span><span class="block font-display text-[16px] text-ink sm:hidden">{{ money(o.total) }}</span></span>
            <span class="font-display text-[17px] text-ink max-sm:hidden">{{ money(o.total) }}</span>
            <AppIcon name="caret-down" class="text-[16px] text-mute transition-transform duration-300" :class="openOrder === o.id && 'rotate-180'" />
          </button>
          <div v-if="openOrder === o.id" class="px-4 pb-5 text-[15px] text-body md:px-5">
            <ul class="grid gap-2">
              <li v-for="i in o.items" :key="i.id" class="flex flex-wrap items-center gap-x-4 rounded-[16px] bg-white px-4 py-1.5">
                <router-link :to="{ name: 'courseDetail', params: { id: i.id } }" class="min-w-0 flex-1 py-1.5 font-semibold text-ink underline-offset-4 hover:underline max-sm:basis-full">{{ getCourse(i.id)?.title }}</router-link>
                <button v-if="!orders.refundProblem(o, i)" type="button" class="min-h-10 font-semibold text-bad underline-offset-4 hover:underline" @click="refunding = { order: o, item: i }">退課</button>
                <span v-else class="py-1.5 text-[14px] text-mute">{{ i.refund != null ? `已退 ${money(i.refund)}` : orders.refundProblem(o, i) }}</span>
                <span class="min-w-[84px] text-right max-sm:ml-auto" :class="i.refund != null && 'line-through'">{{ money(i.price) }}</span>
              </li>
            </ul>
            <p class="mt-3 flex justify-between px-4"><span>組合優惠</span><span>-{{ money(o.bundleDiscount) }}</span></p>
            <p v-if="o.couponDiscount" class="mt-1 flex justify-between px-4"><span>{{ o.coupon }}</span><span>-{{ money(o.couponDiscount) }}</span></p>
            <p class="mt-3 px-4 text-[14px] leading-[1.6] text-mute">{{ REFUND_DAYS }} 天鑑賞期到 {{ deadline(o) }}：進度 {{ REFUND_PROGRESS }}% 以內可以退課，依實付金額的比例退回。</p>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="!isDemo" class="panel">
      <h2 class="panel-title">變更密碼</h2>
      <form class="mt-4 grid gap-3 md:grid-cols-3" @submit.prevent="changePassword">
        <input v-model="pwd.current" type="password" autocomplete="current-password" placeholder="目前的密碼" aria-label="目前的密碼" :maxlength="PASSWORD_MAX" class="field" />
        <input v-model="pwd.next" type="password" autocomplete="new-password" :placeholder="`新密碼（至少 ${PASSWORD_MIN} 個字元）`" aria-label="新密碼" :maxlength="PASSWORD_MAX" class="field" />
        <input v-model="pwd.confirm" type="password" autocomplete="new-password" placeholder="再輸入一次新密碼" aria-label="再輸入一次新密碼" class="field" />
        <p v-if="pwdError" role="alert" class="text-[14px] font-medium text-bad md:col-span-3">{{ pwdError }}</p>
        <button class="btn mt-1 md:w-fit" :disabled="!pwd.current || !pwd.next || busy">更新密碼</button>
      </form>
      <p v-if="others" class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-page px-5 py-4 text-[15px] text-body">這個帳號還在另外 {{ others }} 個裝置或瀏覽器登入中。<button type="button" class="btn btn-ghost btn-sm" :disabled="busy" @click="signOutOthers">全部登出</button></p>
    </section>

    <section class="panel">
      <h2 class="panel-title">資料管理</h2>
      <template v-if="cloudId">
        <p class="mt-3 flex items-center gap-3 text-[15px] font-semibold text-ink" role="status">
          <span class="grid size-8 shrink-0 place-items-center rounded-full text-[16px]" :class="syncState.class"><AppIcon :name="syncState.icon" /></span>{{ syncState.text }}
          <button v-if="sync.status === 'offline' || sync.status === 'problem'" type="button" class="btn btn-ghost btn-sm shrink-0" @click="sync.syncNow()">再試一次</button>
        </p>
        <p class="mt-3 text-[15px] leading-[1.65] text-body">換一台裝置登入，就能接著學。沒有網路時也能照常使用，連上後會自動補傳。</p>
      </template>
      <p v-else class="mt-1 text-[15px] leading-[1.65] text-body">所有資料只存在這個瀏覽器；清除瀏覽器資料或換裝置就看不到，建議定期下載備份。換裝置時，登入後選「還原備份」就能接著學。</p>
      <div class="mt-5 flex flex-wrap gap-3">
        <button type="button" class="btn btn-soft" @click="exportData"><AppIcon name="download-simple" />下載我的資料</button>
        <label class="btn btn-ghost cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand">還原備份<input type="file" accept=".json,application/json" class="sr-only" @change="pickBackup" /></label>
        <button type="button" class="btn btn-ghost [--label:var(--color-bad)]" @click="confirming = 'reset'">{{ isDemo ? '重設示範資料' : '清除學習紀錄' }}</button>
        <button v-if="!isDemo" type="button" class="btn btn-ghost [--label:var(--color-bad)]" @click="confirming = 'delete'">刪除帳號</button>
      </div>
    </section>

    <ModalHost>
      <ConfirmDialog v-if="refunding" v-bind="refundText" @confirm="confirmRefund" @cancel="refunding = null" />
      <ConfirmDialog v-else-if="confirming" v-bind="confirmText[confirming]" :disabled="busy || (needPassword && !deletePassword)" @confirm="onConfirm" @cancel="confirming = ''">
        <form v-if="needPassword" class="mt-5 text-left" @submit.prevent="deletePassword && onConfirm()">
          <label for="delete-password" class="text-[14px] font-semibold text-ink">輸入密碼，確認是你本人</label>
          <input id="delete-password" v-model="deletePassword" type="password" autocomplete="current-password" :maxlength="PASSWORD_MAX" class="field mt-1.5" :class="deleteError && 'border-bad!'" :aria-invalid="Boolean(deleteError)" @input="deleteError = ''" />
          <p v-if="deleteError" role="alert" class="mt-1.5 text-[14px] font-medium text-bad">{{ deleteError }}</p>
        </form>
      </ConfirmDialog>
      <ConfirmDialog v-else-if="backup" v-bind="backupText" @confirm="restoreBackup" @cancel="backup = null" />
    </ModalHost>
  </div>
</template>

<style scoped>
.range { display: block; width: 100%; height: 36px; appearance: none; background: none; cursor: pointer; }
.range::-webkit-slider-runnable-track { height: 12px; border-radius: 99px; background: linear-gradient(var(--color-brand) 0 0) 0 / var(--p) 100% no-repeat var(--color-track); }
.range::-moz-range-track { height: 12px; border-radius: 99px; background: linear-gradient(var(--color-brand) 0 0) 0 / var(--p) 100% no-repeat var(--color-track); }
.range::-webkit-slider-thumb { width: 32px; height: 32px; margin-top: -10px; appearance: none; border: 7px solid var(--color-brand); border-radius: 99px; background: #fff; box-shadow: var(--shadow-md); transition: scale 0.25s var(--ease-spring); }
.range::-moz-range-thumb { width: 18px; height: 18px; border: 7px solid var(--color-brand); border-radius: 99px; background: #fff; box-shadow: var(--shadow-md); }
.range:hover::-webkit-slider-thumb { scale: 1.12; }
</style>
