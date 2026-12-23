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
  <div class="settings">
    <header>
      <h1 class="page-title">帳號設定</h1>
      <p class="page-desc">個人資料、學習目標與訂單紀錄</p>
    </header>

    <section>
      <h2>個人資料</h2>
      <div>
      <div class="flex flex-wrap items-start gap-6">
        <UserAvatar :size="72" />
        <div class="min-w-[240px] flex-1">
          <form class="flex max-w-[420px] items-end gap-3" @submit.prevent="attempt(() => auth.rename(name), '暱稱已更新')">
            <label class="flex-1 text-ui font-bold">暱稱
              <input v-model="name" maxlength="20" class="field mt-1.5 font-normal" />
            </label>
            <button class="btn" :disabled="name.trim() === account?.name">儲存</button>
          </form>
          <p class="mt-3 text-ui text-ink-2">登入帳號：{{ account?.email }}</p>
          <div class="mt-4 flex items-center gap-2" role="radiogroup" aria-label="頭像顏色">
            <button v-for="(c, i) in AVATAR_COLORS" :key="c" role="radio" :aria-checked="profile.avatarColor === c" :aria-label="`頭像顏色 ${i + 1}`"
              class="grid size-9 place-items-center rounded-full text-note text-white" :style="{ backgroundColor: c }"
              @click="profile.avatarColor = c">
              <i v-if="profile.avatarColor === c" class="fa-solid fa-check"></i>
            </button>
          </div>
        </div>
      </div>
      </div>
    </section>

    <section>
      <h2>每週學習目標</h2>
      <div>
      <div class="flex max-w-[520px] items-center gap-4">
        <input v-model.number="profile.weeklyGoal" type="range" min="1" max="30" aria-label="每週學習目標（小時）" class="flex-1 accent-ink" />
        <span class="w-24 text-right font-title text-h3 font-bold">{{ profile.weeklyGoal }} 小時</span>
      </div>
      <p class="mt-2 text-note text-ink-2">會顯示在學習總覽，依你完成的章節長度計算進度。</p>
      </div>
    </section>

    <section>
      <h2>訂單紀錄<span v-if="orders.list.length" class="block font-sans text-note font-normal text-ink-3">共 {{ orders.list.length }} 筆，{{ money(totalSpent) }}</span></h2>
      <div>
      <p v-if="!orders.list.length" class="text-ink-2">還沒有訂單</p>
      <ul v-else class="-mt-3 divide-y divide-line">
        <li v-for="o in orders.list" :key="o.id" class="py-3">
          <button class="flex w-full flex-wrap items-center justify-between gap-2 text-left" :aria-expanded="openOrder === o.id" @click="openOrder = openOrder === o.id ? null : o.id">
            <span><b class="text-ui text-ink">{{ o.id }}</b><span class="ml-3 text-note text-ink-2">{{ formatDate(o.createdAt) }}・{{ o.items.length }} 門課程・{{ paymentLabel(o.payment) }}</span></span>
            <span class="text-ui font-bold text-ink">{{ money(o.total) }} <i class="fa-solid fa-chevron-down ml-1 text-note text-ink-3 transition-transform" :class="{ 'rotate-180': openOrder === o.id }"></i></span>
          </button>
          <div v-if="openOrder === o.id" class="mt-3 rounded-lg bg-paper p-4 text-ink-2">
            <p v-for="i in o.items" :key="i.id" class="flex justify-between py-1">
              <router-link :to="{ name: 'courseDetail', params: { id: i.id } }" class="hover:underline">{{ getCourse(i.id)?.title }}</router-link><span>{{ money(i.price) }}</span>
            </p>
            <p class="mt-2 flex justify-between border-t border-line pt-2"><span>平台優惠</span><span>-{{ money(o.platformDiscount) }}</span></p>
            <p v-if="o.couponDiscount" class="flex justify-between pt-1"><span>{{ o.coupon }}</span><span>-{{ money(o.couponDiscount) }}</span></p>
          </div>
        </li>
      </ul>
      </div>
    </section>

    <section v-if="!isDemo">
      <h2>變更密碼</h2>
      <div>
      <form class="grid max-w-[420px] gap-3" @submit.prevent="changePassword">
        <input v-model="pwd.current" type="password" autocomplete="current-password" placeholder="目前的密碼" aria-label="目前的密碼" class="field" />
        <input v-model="pwd.next" type="password" autocomplete="new-password" placeholder="新密碼（至少 8 個字元）" aria-label="新密碼" class="field" />
        <input v-model="pwd.confirm" type="password" autocomplete="new-password" placeholder="再輸入一次新密碼" aria-label="再輸入一次新密碼" class="field" />
        <button class="btn w-fit" :disabled="!pwd.current || !pwd.next">更新密碼</button>
      </form>
      </div>
    </section>

    <section>
      <h2>資料管理</h2>
      <div>
      <p class="max-w-[40em] text-ink-2">所有資料只存在這個瀏覽器；清除瀏覽器資料或換裝置就看不到，建議定期下載備份。</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <button class="btn btn-ghost" @click="exportData">下載我的資料</button>
        <button class="btn btn-ghost !text-bad" @click="confirming = 'reset'">{{ isDemo ? '還原示範資料' : '清除學習紀錄' }}</button>
        <button v-if="!isDemo" class="btn btn-ghost !text-bad" @click="confirming = 'delete'">刪除帳號</button>
      </div>
      </div>
    </section>

    <ConfirmDialog v-if="confirming" v-bind="confirmText[confirming]" @confirm="onConfirm" @cancel="confirming = ''" />
  </div>
</template>

<style scoped>
.settings section { display: grid; gap: 12px 40px; border-top: 1px solid var(--color-line); margin-top: 32px; padding-top: 32px; }
.settings section > h2 { font-size: var(--text-lead); }
@media (min-width: 768px) { .settings section { grid-template-columns: 160px minmax(0, 1fr); } }
</style>
