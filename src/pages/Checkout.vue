<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import LevelTag from '../components/common/LevelTag.vue'
import { useAuth } from '../composables/useAuth.js'
import { useCart } from '../composables/useCart.js'
import { useFit } from '../composables/useFit.js'
import { useLogin } from '../composables/useLogin.js'
import { useToast } from '../composables/useToast.js'
import { getCourse } from '../data/courses.js'
import { useCartStore } from '../stores/cart.js'
import { REFUND_DAYS, REFUND_PROGRESS, paymentMethods, useOrdersStore } from '../stores/orders.js'
import { useProfileStore } from '../stores/profile.js'
import { useRewardsStore } from '../stores/rewards.js'
import { inOrder, missingPrereqs, weeksFor } from '../utils/fit.js'
import { formatDate, money } from '../utils/format.js'
import { calculateTotals, couponProblem, nextTier, tierOf } from '../utils/pricing.js'

const route = useRoute()
const { cartCourses, cartCount, removeFromCart, addToCart, isInCart } = useCart()
const { isLoggedIn } = useAuth()
const { openLogin } = useLogin()
const { toast } = useToast()
const { user } = useFit()
const cart = useCartStore()
const orders = useOrdersStore()
const profile = useProfileStore()
const rewards = useRewardsStore()

const rows = computed(() => inOrder(cartCourses.value))
/* 還沒具備、也沒一起選的先修；多門課需要同一門時只列一次 */
const missing = computed(() => {
  const list = cartCourses.value.flatMap((c) => missingPrereqs(c, user.value)).filter((c) => !isInCart(c.id))
  return inOrder([...new Map(list.map((c) => [c.id, c])).values()])
})
const hours = computed(() => cartCourses.value.reduce((sum, c) => sum + c.hours, 0))

const payment = ref('card')
/* 從成就背包點「去使用」過來：先記住這張券，購物車還沒有課也不會掉 */
if (route.query.coupon) cart.coupon = String(route.query.coupon)
const prices = computed(() => cartCourses.value.map((c) => c.priceValue))
const subtotal = computed(() => prices.value.reduce((s, p) => s + p, 0))
/* 用過與過期的不列出；未達門檻的列出但不能選，讓人知道還差多少 */
const coupons = computed(() => rewards.coupons
  .filter((c) => c.status === 'usable')
  .map((c) => ({ ...c, problem: couponProblem(c, subtotal.value) })))
const picked = computed(() => coupons.value.find((c) => c.name === cart.coupon) || null)
const coupon = computed(() => (picked.value?.problem ? null : picked.value))
const totals = computed(() => calculateTotals(prices.value, coupon.value))
const tier = computed(() => tierOf(cartCount.value))
const next = computed(() => nextTier(cartCount.value))

function remove(course) {
  removeFromCart(course.id)
  toast('已移除課程', { action: '復原', onAction: () => addToCart(course.id) })
}

/* 訂單要記在帳號底下：未登入時先登入，登入後回到這裡再確認一次金額 */
const order = ref(null)
const purchased = computed(() => order.value?.items.map((i) => getCourse(i.id)) || [])
function confirmCheckout() {
  if (!isLoggedIn.value) return openLogin({ message: '登入或註冊後即可完成結帳，購物車會保留' })
  order.value = orders.checkout({ coupon: coupon.value, payment: payment.value })
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <Header />

    <main class="mx-auto w-full max-w-[960px] flex-1 px-4 py-8 md:px-6 md:py-12">
      <nav aria-label="所在位置" class="mb-8 flex items-center gap-2 text-[14px] text-[#666]">
        <router-link :to="{ name: 'home' }" class="-my-2 py-2 transition-colors hover:text-[#3672B5]">首頁</router-link>
        <i class="fa-solid fa-chevron-right text-[11px]"></i>
        <span aria-current="page" class="text-[#333]">結帳</span>
      </nav>

      <!-- 完成：接著排進課表 -->
      <section v-if="order" class="rounded-2xl border border-[#BFE3CF] bg-white p-6 md:p-8">
        <div class="flex items-center gap-3">
          <span class="grid size-10 shrink-0 place-items-center rounded-full bg-[#1A5C3A] text-white"><i class="fa-solid fa-check"></i></span>
          <div>
            <h1 class="text-[24px] font-black tracking-[-0.48px] text-[#111]">購買完成</h1>
            <p class="text-[14px] text-[#666]">訂單 {{ order.id }} · {{ purchased.length }} 門課程 · 實付 {{ money(order.total) }}</p>
          </div>
        </div>
        <ul class="mt-6 divide-y divide-[#F0F2F5] border-y border-[#F0F2F5]">
          <li v-for="course in purchased" :key="course.id" class="flex items-center gap-4 py-3">
            <img :src="course.image" alt="" class="h-12 w-16 shrink-0 rounded-lg object-cover sm:w-20" />
            <p class="min-w-0 flex-1 text-[14px] font-bold leading-[20px] text-[#111]">{{ course.title }}</p>
            <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="shrink-0 text-[14px] font-semibold text-[#3672B5] hover:underline">開始學習 →</router-link>
          </li>
        </ul>
        <p class="mt-5 text-[14px] text-[#444]">把課排進你每週有空的時間，比較容易持續下去。</p>
        <div class="mt-3 flex flex-wrap gap-3">
          <router-link :to="{ name: 'schedule', query: { plan: order.items.map((i) => i.id).join() } }" class="btn"><i class="fa-regular fa-clock"></i>安排學習時間</router-link>
          <router-link :to="{ name: 'myCourses' }" class="btn btn-ghost">看已購課程</router-link>
        </div>
        <p class="mt-5 text-[13px] text-[#666]">{{ REFUND_DAYS }} 天鑑賞期：發現不適合，進度 {{ REFUND_PROGRESS }}% 以內都能在<router-link :to="{ name: 'settings', hash: '#orders' }" class="font-semibold text-[#3672B5] hover:underline">訂單紀錄</router-link>退課。</p>
      </section>

      <template v-else>
        <h1 class="text-[32px] font-black tracking-[-0.64px] text-[#111]">確認訂單</h1>
        <p class="mt-1 text-[14px] text-[#666]">請確認以下課程內容，確認無誤後即可完成結帳</p>

        <div v-if="!cartCount" class="mt-16 flex flex-col items-center gap-3 text-center">
          <div class="grid size-20 place-items-center rounded-full bg-[#F0F2F5]"><i class="fa-solid fa-bag-shopping text-[32px] text-[#B5BAC2]"></i></div>
          <p class="mt-1 text-[18px] font-bold text-[#444]">購物車是空的</p>
          <p v-if="picked" class="rounded-lg bg-[#FFF9EC] px-4 py-2 text-[14px] text-[#7A5008]"><i class="fa-solid fa-ticket mr-1.5 text-[12px]"></i>已選用「{{ picked.label }}」，選好課程後結帳時會自動套用</p>
          <p v-else class="text-[14px] text-[#666]">快去探索課程，挑出適合你的模組吧！</p>
          <router-link :to="{ name: 'search' }" class="mt-2 rounded-lg bg-[#3672B5] px-6 py-2.5 text-[14px] font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2d5f97] hover:shadow-lg">探索課程</router-link>
        </div>

        <div v-else class="mt-8 flex flex-col gap-6 lg:flex-row lg:gap-8">
          <div class="min-w-0 flex-1 space-y-4">
            <section class="rounded-xl border border-[#E4E6EA] bg-white">
              <h2 class="border-b border-[#E4E6EA] px-4 py-4 text-[14px] font-bold text-[#111] md:px-6">已選課程（{{ cartCount }}）<span class="font-medium text-[#666]">依學習順序排列</span></h2>
              <TransitionGroup name="list" tag="ul" class="relative divide-y divide-[#F0F2F5]">
                <li v-for="course in rows" :key="course.id" class="flex items-center gap-3 bg-white px-4 py-4 md:gap-4 md:px-6">
                  <img :src="course.image" alt="" class="size-16 shrink-0 rounded-lg object-cover" />
                  <div class="min-w-0 flex-1">
                    <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="text-[14px] font-bold leading-[20px] text-[#111] hover:text-[#2D5F97] hover:underline">{{ course.title }}</router-link>
                    <p class="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#666]"><LevelTag :level="course.level" />{{ course.instructor }} · {{ course.hours }} 小時</p>
                  </div>
                  <p class="shrink-0 text-right text-[14px] font-extrabold text-[#111]">{{ course.price }}</p>
                  <button type="button" :aria-label="`移除「${course.title}」`" class="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-[#6E6E6E] transition-colors hover:bg-[#FEE2E2] hover:text-[#C0392B]" @click="remove(course)"><i class="fa-solid fa-xmark text-[14px]"></i></button>
                </li>
              </TransitionGroup>
              <p class="border-t border-[#E4E6EA] px-4 py-3 text-[13px] text-[#444] md:px-6"><i class="fa-regular fa-clock mr-1.5 text-[#1B3A5C]"></i>共 {{ hours }} 小時。以你每週 {{ profile.weeklyGoal }} 小時來算，約 {{ weeksFor(hours, profile.weeklyGoal) }} 週上完</p>
            </section>

            <section v-if="missing.length" class="rounded-xl border border-[#F5D87A] bg-[#FFF9EC] px-4 py-4 md:px-6">
              <h2 class="text-[14px] font-bold text-[#7A5008]">上這些課之前，建議先會</h2>
              <ul class="mt-1.5 divide-y divide-[#F3E3B5]">
                <li v-for="m in missing" :key="m.id" class="flex flex-wrap items-center gap-x-4 py-1.5 text-[13px] text-[#5E3F08]">
                  <span class="min-w-0 flex-1 font-semibold max-sm:basis-full max-sm:pt-1.5">{{ m.title }}<span class="ml-2 font-normal">{{ m.price }}</span></span>
                  <button type="button" class="min-h-9 font-bold hover:underline" @click="addToCart(m.id)">一起加入</button>
                  <button type="button" class="min-h-9 font-semibold hover:underline" @click="profile.toggleKnown(m.id)">我已經會了</button>
                </li>
              </ul>
            </section>

            <section class="rounded-xl border border-[#E4E6EA] bg-white p-4 md:p-6">
              <h2 class="text-[14px] font-bold text-[#111]">折價券</h2>
              <p v-if="!isLoggedIn" class="mt-2 text-[13px] text-[#666]">登入後可以使用成就折價券。</p>
              <p v-else-if="!coupons.length" class="mt-2 text-[13px] text-[#666]">目前沒有可用的折價券，<router-link :to="{ name: 'achievements' }" class="font-semibold text-[#3672B5] hover:underline">解鎖成就</router-link>就能獲得。</p>
              <div v-else class="mt-3 flex flex-col gap-2">
                <label v-for="c in [{ name: '', label: '不使用' }, ...coupons]" :key="c.name" class="flex min-h-11 items-center gap-3 rounded-lg border px-4 py-2 text-[13px]"
                  :class="[(coupon?.name || '') === c.name ? 'border-[#3672B5] bg-[#EEF5FC]' : 'border-[#E4E6EA]', c.problem ? 'text-[#666]' : 'cursor-pointer text-[#222]']">
                  <input type="radio" name="coupon" :checked="(coupon?.name || '') === c.name" :disabled="Boolean(c.problem)" class="accent-[#3672B5]" @change="cart.coupon = c.name" />
                  <b>{{ c.label }}</b>
                  <span v-if="c.name" class="ml-auto text-right text-[12px]">{{ c.problem || `${formatDate(c.expiresAt)} 前有效` }}</span>
                </label>
              </div>
            </section>

            <section class="rounded-xl border border-[#E4E6EA] bg-white p-4 md:p-6">
              <h2 class="text-[14px] font-bold text-[#111]">付款方式</h2>
              <div class="mt-3 grid gap-2 sm:grid-cols-3">
                <label v-for="m in paymentMethods" :key="m.value" class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 text-[13px] font-semibold"
                  :class="payment === m.value ? 'border-[#3672B5] bg-[#EEF5FC] text-[#1B3A5C]' : 'border-[#E4E6EA] text-[#444]'">
                  <input v-model="payment" type="radio" name="payment" :value="m.value" class="accent-[#3672B5]" /><i :class="m.icon"></i>{{ m.label }}
                </label>
              </div>
            </section>
          </div>

          <aside class="shrink-0 lg:w-[320px]">
            <div class="sticky top-24 space-y-4">
              <section class="rounded-xl border border-[#E4E6EA] bg-white p-6">
                <h2 class="text-[14px] font-bold text-[#111]">訂單摘要</h2>
                <dl class="mt-4 space-y-3 text-[14px]">
                  <div class="flex justify-between"><dt class="text-[#666]">小計（{{ cartCount }} 門課程）</dt><dd class="text-[#111]">{{ money(totals.subtotal) }}</dd></div>
                  <div class="flex justify-between"><dt class="text-[#666]">組合優惠（{{ tier.count }} 門{{ next ? '' : '以上' }} {{ tier.label }}）</dt><dd class="text-[#0B7A55]">-{{ money(totals.bundleDiscount) }}</dd></div>
                  <div v-if="totals.couponDiscount" class="flex justify-between"><dt class="text-[#666]">{{ coupon.label }}</dt><dd class="text-[#0B7A55]">-{{ money(totals.couponDiscount) }}</dd></div>
                  <div class="flex items-center justify-between border-t border-[#E4E6EA] pt-3"><dt class="font-bold text-[#111]">合計</dt><dd class="text-[24px] font-black tracking-[-0.48px] text-[#111]">{{ money(totals.total) }}</dd></div>
                </dl>
                <p v-if="next" class="mt-3 rounded-lg bg-[#FFF1E8] px-3 py-2 text-[13px] font-semibold text-[#B23C00]">再選 {{ next.count - cartCount }} 門，全部打 {{ next.label }}</p>

                <button type="button" class="mt-5 w-full rounded-lg bg-[#3672B5] py-3 text-[14px] font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2d5f97] hover:shadow-lg active:translate-y-0" @click="confirmCheckout">{{ isLoggedIn ? '確認結帳' : '登入並結帳' }}</button>
                <p class="mt-3 text-center text-[12px] text-[#666]"><i class="fa-solid fa-lock mr-1"></i>示範環境，不會實際扣款 · {{ REFUND_DAYS }} 天鑑賞期</p>
              </section>
              <router-link :to="{ name: 'search' }" class="block py-2 text-center text-[14px] font-medium text-[#3672B5] transition-colors hover:text-[#2d5f97]">← 繼續選課</router-link>
            </div>
          </aside>
        </div>
      </template>
    </main>

    <Footer />
  </div>
</template>
