<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import UserAvatar from '../../components/common/UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { getCourse } from '../../data/courses.js'
import { useAuthStore } from '../../stores/auth.js'
import { useCartStore } from '../../stores/cart.js'
import { useLearningStore } from '../../stores/learning.js'
import { useNotesStore } from '../../stores/notes.js'
import { paymentMethods, useOrdersStore } from '../../stores/orders.js'
import { AVATAR_COLORS, useProfileStore } from '../../stores/profile.js'
import { useRewardsStore } from '../../stores/rewards.js'
import { useScheduleStore } from '../../stores/schedule.js'
import { deleteAccount } from '../../stores/session.js'
import { downloadFile, formatDate, money } from '../../utils/format.js'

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

const openOrder = ref(null)
const paymentLabel = (value) => paymentMethods.find((m) => m.value === value)?.label
const totalSpent = computed(() => orders.list.reduce((s, o) => s + o.total, 0))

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
      <p class="page-desc">個人資料、學習目標與訂單紀錄</p>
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
          <div class="mt-4 flex items-center gap-2" role="radiogroup" aria-label="頭像顏色">
            <button v-for="(c, i) in AVATAR_COLORS" :key="c" role="radio" :aria-checked="profile.avatarColor === c" :aria-label="`頭像顏色 ${i + 1}`"
              class="grid size-8 place-items-center rounded-full text-[11px] text-white transition-transform hover:scale-110" :style="{ backgroundColor: c }"
              @click="profile.avatarColor = c">
              <i v-if="profile.avatarColor === c" class="fa-solid fa-check"></i>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2 class="panel-title">每週學習目標</h2>
      <div class="mt-4 flex max-w-[520px] items-center gap-4">
        <input v-model.number="profile.weeklyGoal" type="range" min="1" max="30" aria-label="每週學習目標（小時）" class="flex-1 accent-[#3672B5]" />
        <span class="w-20 text-right text-[18px] font-black text-[#111]">{{ profile.weeklyGoal }} 小時</span>
      </div>
      <p class="mt-2 text-[12px] text-[#666]">會顯示在學習總覽，依你完成的章節長度計算進度。</p>
    </section>

    <section class="panel">
      <div class="flex items-center justify-between">
        <h2 class="panel-title">訂單紀錄</h2>
        <span v-if="orders.list.length" class="text-[12px] text-[#666]">共 {{ orders.list.length }} 筆 · {{ money(totalSpent) }}</span>
      </div>
      <p v-if="!orders.list.length" class="py-8 text-center text-[13px] text-[#666]">還沒有訂單</p>
      <ul v-else class="mt-3 divide-y divide-[#EEF0F3]">
        <li v-for="o in orders.list" :key="o.id" class="py-3">
          <button class="flex w-full flex-wrap items-center justify-between gap-2 text-left" :aria-expanded="openOrder === o.id" @click="openOrder = openOrder === o.id ? null : o.id">
            <span><b class="text-[14px] text-[#111]">{{ o.id }}</b><span class="ml-3 text-[12px] text-[#666]">{{ formatDate(o.createdAt) }} · {{ o.items.length }} 門課程 · {{ paymentLabel(o.payment) }}</span></span>
            <span class="text-[14px] font-bold text-[#111]">{{ money(o.total) }} <i class="fa-solid fa-chevron-down ml-1 text-[11px] text-[#5F6673] transition-transform" :class="{ 'rotate-180': openOrder === o.id }"></i></span>
          </button>
          <div v-if="openOrder === o.id" class="mt-3 rounded-xl bg-[#F8F9FA] p-4 text-[13px] text-[#444]">
            <p v-for="i in o.items" :key="i.id" class="flex justify-between py-1">
              <router-link :to="{ name: 'courseDetail', params: { id: i.id } }" class="hover:underline">{{ getCourse(i.id)?.title }}</router-link><span>{{ money(i.price) }}</span>
            </p>
            <p class="mt-2 flex justify-between border-t border-[#E4E6EA] pt-2"><span>平台優惠</span><span>-{{ money(o.platformDiscount) }}</span></p>
            <p v-if="o.couponDiscount" class="flex justify-between pt-1"><span>{{ o.coupon }}</span><span>-{{ money(o.couponDiscount) }}</span></p>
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

    <ConfirmDialog v-if="confirming" v-bind="confirmText[confirming]" @confirm="onConfirm" @cancel="confirming = ''" />
  </div>
</template>
