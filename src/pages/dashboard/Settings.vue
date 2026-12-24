<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import UserAvatar from '../../components/common/UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { useToast } from '../../composables/useToast.js'
import { getCourse } from '../../data/courses.js'
import { useAuthStore } from '../../stores/auth.js'
import { useCartStore } from '../../stores/cart.js'
import { useLearningStore } from '../../stores/learning.js'
import { useNotesStore } from '../../stores/notes.js'
import { REFUND_DAYS, REFUND_PROGRESS, paymentMethods, useOrdersStore } from '../../stores/orders.js'
import { AVATAR_COLORS, useProfileStore } from '../../stores/profile.js'
import { useRewardsStore } from '../../stores/rewards.js'
import { useScheduleStore } from '../../stores/schedule.js'
import { deleteAccount } from '../../stores/session.js'
import { describePrefs, hasPrefs } from '../../utils/fit.js'
import { downloadFile, formatDate, money } from '../../utils/format.js'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { account, isDemo } = useAuth()
const { toast } = useToast()
const profile = useProfileStore()
const orders = useOrdersStore()
const learning = useLearningStore()

const userStores = {
  profile, orders, learning, notes: useNotesStore(), rewards: useRewardsStore(), schedule: useScheduleStore(), cart: useCartStore()
}

const name = ref('')
watch(account, (a) => { if (a) name.value = a.name }, { immediate: true })

function attempt(action, message) {
  return Promise.resolve().then(action).then(() => toast(message)).catch((e) => toast(e.message, { type: 'error' }))
}

const pwd = reactive({ current: '', next: '', confirm: '' })
function changePassword() {
  attempt(async () => {
    if (pwd.next !== pwd.confirm) throw new Error('兩次輸入的新密碼不一致')
    await auth.changePassword(pwd.current, pwd.next)
    Object.assign(pwd, { current: '', next: '', confirm: '' })
  }, '密碼已更新')
}

function exportData() {
  const data = { exportedAt: new Date().toISOString(), account: { name: account.value.name, email: account.value.email } }
  for (const [key, store] of Object.entries(userStores)) data[key] = store.$state
  downloadFile('學易點-我的資料.json', JSON.stringify(data, null, 2), 'application/json')
  toast('已下載你的資料')
}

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
  nextTick(() => ordersRoot.value.scrollIntoView({ block: 'center' }))
})

const confirming = ref('')
const confirmText = {
  reset: { title: '清除所有學習紀錄？', body: '課程進度、筆記、課表、成就、訂單與購物車都會清除，無法復原。', action: '清除紀錄' },
  delete: { title: '刪除這個帳號？', body: '帳號與它的所有學習紀錄會從這個瀏覽器移除，無法復原。', action: '刪除帳號' }
}
function onConfirm() {
  const kind = confirming.value
  confirming.value = ''
  if (kind === 'reset') {
    Object.values(userStores).forEach((store) => store.$restore())
    toast(isDemo.value ? '已還原成預設的示範資料' : '學習紀錄已清除')
    return
  }
  router.push({ name: 'home' }).then(() => {
    deleteAccount()
    toast('帳號已刪除')
  })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="page-title">帳號設定</h1>
      <p class="page-desc">個人資料、選課條件與訂單紀錄</p>
    </header>

    <section class="panel">
      <h2 class="panel-title">個人資料</h2>
      <div class="mt-5 flex flex-wrap items-start gap-6">
        <UserAvatar :size="72" />
        <div class="min-w-[240px] flex-1">
          <form class="flex max-w-[420px] items-end gap-3" @submit.prevent="attempt(() => auth.rename(name), '暱稱已更新')">
            <label class="flex-1 text-[13px] font-medium text-[#555]">暱稱
              <input v-model="name" maxlength="20" class="field mt-1.5" />
            </label>
            <button class="btn h-[42px]" :disabled="name.trim() === account?.name">儲存</button>
          </form>
          <p class="mt-3 text-[13px] text-[#666]">登入帳號：{{ account?.email }}</p>
          <p id="avatar-label" class="mt-4 text-[13px] text-[#666]">頭像顏色</p>
          <div class="mt-2 flex items-center gap-2" role="radiogroup" aria-labelledby="avatar-label">
            <button v-for="(c, i) in AVATAR_COLORS" :key="c" role="radio" :aria-checked="profile.avatarColor === c" :aria-label="`頭像顏色 ${i + 1}`"
              class="grid size-9 place-items-center rounded-full text-[12px] text-white transition-transform hover:scale-110" :style="{ backgroundColor: c }"
              @click="profile.avatarColor = c">
              <i v-if="profile.avatarColor === c" class="fa-solid fa-check"></i>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2 class="panel-title">選課條件</h2>
      <p class="mt-1 text-[13px] text-[#666]">全站的適配度都照這些條件計算，隨時可以改。</p>
      <div class="mt-4 flex max-w-[520px] items-center gap-4">
        <label for="weekly" class="shrink-0 text-[13px] font-medium text-[#555]">每週學習目標</label>
        <input id="weekly" type="range" min="0.5" max="30" step="0.5" :value="profile.weeklyGoal" class="h-9 min-w-0 flex-1 accent-[#3672B5]" @input="profile.setWeeklyHours(Number($event.target.value))" />
        <span class="w-[84px] shrink-0 text-right text-[18px] font-black text-[#111]">{{ profile.weeklyGoal }} 小時</span>
      </div>
      <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-[#F8F9FA] px-4 py-2.5 text-[13px] text-[#444]">
        <p class="min-w-0 flex-1 basis-[240px]">{{ hasPrefs(profile.prefs) ? describePrefs(profile.prefs).join('、') : '還沒設定想學的方向與程度' }}</p>
        <span class="flex gap-4">
          <button type="button" class="min-h-9 font-semibold text-[#3672B5] hover:underline" @click="openPrefs()">{{ hasPrefs(profile.prefs) ? '修改' : '設定條件' }}</button>
          <button v-if="hasPrefs(profile.prefs)" type="button" class="min-h-9 font-semibold text-[#666] hover:underline" @click="clearPrefs">清除</button>
        </span>
      </div>
      <template v-if="known.length">
        <h3 class="mt-5 text-[13px] font-medium text-[#555]">標記為「我已經會了」的課</h3>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li v-for="c in known" :key="c.id" class="flex items-center rounded-lg border border-[#E4E6EA] bg-white pl-3 text-[13px] text-[#333]">{{ c.title }}
            <button type="button" :aria-label="`取消「${c.title}」的標記`" class="grid size-9 place-items-center text-[#6E6E6E] hover:text-[#C0392B]" @click="profile.toggleKnown(c.id)"><i class="fa-solid fa-xmark text-[12px]"></i></button>
          </li>
        </ul>
      </template>
    </section>

    <section ref="ordersRoot" class="panel">
      <div class="flex items-center justify-between gap-3">
        <h2 class="panel-title">訂單紀錄</h2>
        <span v-if="orders.list.length" class="text-[13px] text-[#666]">共 {{ orders.list.length }} 筆 · {{ money(totalSpent) }}</span>
      </div>
      <p v-if="!orders.list.length" class="py-8 text-center text-[13px] text-[#666]">還沒有訂單</p>
      <ul v-else class="mt-3 divide-y divide-[#EEF0F3]">
        <li v-for="o in orders.list" :key="o.id" class="py-1">
          <button type="button" class="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 text-left" :aria-expanded="openOrder === o.id" @click="openOrder = openOrder === o.id ? null : o.id">
            <span><b class="text-[14px] text-[#111]">{{ o.id }}</b><span class="ml-3 text-[13px] text-[#666]">{{ formatDate(o.createdAt) }} · {{ o.items.length }} 門課程 · {{ paymentLabel(o.payment) }}</span></span>
            <span class="text-[14px] font-bold text-[#111]">{{ money(o.total) }} <i class="fa-solid fa-chevron-down ml-1 text-[11px] text-[#6E6E6E] transition-transform" :class="openOrder === o.id && 'rotate-180'"></i></span>
          </button>
          <div v-if="openOrder === o.id" class="mb-3 mt-1 rounded-xl bg-[#F8F9FA] px-4 py-3 text-[13px] text-[#444]">
            <div v-for="i in o.items" :key="i.id" class="flex min-h-9 flex-wrap items-center gap-x-4">
              <router-link :to="{ name: 'courseDetail', params: { id: i.id } }" class="min-w-0 flex-1 hover:underline max-sm:basis-full max-sm:pt-1.5">{{ getCourse(i.id)?.title }}</router-link>
              <button v-if="!orders.refundProblem(o, i)" type="button" class="min-h-9 font-semibold text-[#C0392B] hover:underline" @click="refunding = { order: o, item: i }">退課</button>
              <span v-else class="text-[12px] text-[#666]">{{ i.refund != null ? `已退 ${money(i.refund)}` : orders.refundProblem(o, i) }}</span>
              <span class="min-w-[76px] text-right max-sm:ml-auto" :class="i.refund != null && 'line-through'">{{ money(i.price) }}</span>
            </div>
            <p class="mt-2 flex justify-between border-t border-[#E4E6EA] pt-2"><span>組合優惠</span><span>-{{ money(o.bundleDiscount) }}</span></p>
            <p v-if="o.couponDiscount" class="flex justify-between pt-1"><span>{{ o.coupon }}</span><span>-{{ money(o.couponDiscount) }}</span></p>
            <p class="mt-2 text-[12px] text-[#666]">{{ REFUND_DAYS }} 天鑑賞期到 {{ deadline(o) }}：進度 {{ REFUND_PROGRESS }}% 以內可以退課，依實付金額的比例退回。</p>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="!isDemo" class="panel">
      <h2 class="panel-title">變更密碼</h2>
      <form class="mt-4 grid max-w-[720px] gap-3 md:grid-cols-3" @submit.prevent="changePassword">
        <input v-model="pwd.current" type="password" autocomplete="current-password" placeholder="目前的密碼" aria-label="目前的密碼" class="field" />
        <input v-model="pwd.next" type="password" autocomplete="new-password" placeholder="新密碼（至少 8 個字元）" aria-label="新密碼" class="field" />
        <input v-model="pwd.confirm" type="password" autocomplete="new-password" placeholder="再輸入一次新密碼" aria-label="再輸入一次新密碼" class="field" />
        <button class="btn md:w-fit" :disabled="!pwd.current || !pwd.next">更新密碼</button>
      </form>
    </section>

    <section class="panel">
      <h2 class="panel-title">資料管理</h2>
      <p class="mt-1 text-[13px] text-[#666]">所有資料只存在這個瀏覽器；清除瀏覽器資料或換裝置就看不到，建議定期下載備份。</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <button class="btn btn-ghost" @click="exportData"><i class="fa-solid fa-download"></i>下載我的資料</button>
        <button class="btn btn-ghost !text-[#C0392B]" @click="confirming = 'reset'">{{ isDemo ? '還原示範資料' : '清除學習紀錄' }}</button>
        <button v-if="!isDemo" class="btn btn-ghost !text-[#C0392B]" @click="confirming = 'delete'">刪除帳號</button>
      </div>
    </section>

    <ConfirmDialog v-if="refunding" v-bind="refundText" @confirm="confirmRefund" @cancel="refunding = null" />
    <ConfirmDialog v-if="confirming" v-bind="confirmText[confirming]" @confirm="onConfirm" @cancel="confirming = ''" />
  </div>
</template>
