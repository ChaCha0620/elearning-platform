<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import { useCart } from '../composables/useCart.js'
import { useAuth } from '../composables/useAuth.js'
import { useLogin } from '../composables/useLogin.js'
import { useToast } from '../composables/useToast.js'
import { getCourse } from '../data/courses.js'
import { paymentMethods, useOrdersStore } from '../stores/orders.js'
import { useRewardsStore } from '../stores/rewards.js'
import { formatDate, money } from '../utils/format.js'
import { calculateTotals, couponProblem } from '../utils/pricing.js'

const route = useRoute()
const router = useRouter()
const { cartCourses, cartCount, removeFromCart, addToCart } = useCart()
const { isLoggedIn } = useAuth()
const { openLogin } = useLogin()
const { toast } = useToast()
const orders = useOrdersStore()
const rewards = useRewardsStore()

const order = ref(null)
const purchased = computed(() => order.value?.items.map((i) => getCourse(i.id)) || [])

const payment = ref('card')
const couponName = ref(String(route.query.coupon || ''))
const prices = computed(() => cartCourses.value.map((c) => c.priceValue))
const subtotal = computed(() => prices.value.reduce((s, p) => s + p, 0))
/* 用過與過期的不列出；未達門檻的列出但不能選，讓人知道還差多少 */
const coupons = computed(() => rewards.coupons
  .filter((c) => c.status === 'usable')
  .map((c) => ({ ...c, problem: couponProblem(c, subtotal.value) })))
const coupon = computed(() => coupons.value.find((c) => c.name === couponName.value && !c.problem) || null)
const totals = computed(() => calculateTotals(prices.value, coupon.value))

function remove(course) {
  removeFromCart(course.id)
  toast('已移除課程', { action: '復原', onAction: () => addToCart(course.id, { price: course.priceValue }) })
}

/* 訂單要記在帳號底下：未登入時先登入，登入後回到這裡再確認一次金額 */
function confirmCheckout() {
  if (!isLoggedIn.value) return openLogin({ message: '登入或註冊後即可完成結帳，購物車會保留' })
  order.value = orders.checkout({ coupon: coupon.value, payment: payment.value })
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA] pt-20">
    <Header />

    <main class="mx-auto max-w-[960px] px-4 py-8 md:px-6 md:py-12">
      <!-- Breadcrumb -->
      <nav class="mb-8 flex items-center gap-2 text-sm text-[#666]">
        <router-link :to="{ name: 'home' }" class="transition-colors hover:text-[#3672B5]">首頁</router-link>
        <i class="fa-solid fa-chevron-right text-[10px]"></i>
        <span class="text-[#555]">結帳</span>
      </nav>

      <!-- Success state -->
      <section v-if="order" class="rounded-2xl border border-[#D4EFDF] bg-white p-8">
        <div class="flex items-center gap-3">
          <span class="grid size-10 place-items-center rounded-full bg-[#1A5C3A] text-white">
            <i class="fa-solid fa-check"></i>
          </span>
          <div>
            <h1 class="text-[24px] font-black tracking-[-0.48px] text-[#111]">購買完成</h1>
            <p class="text-sm text-[#666]">訂單 {{ order.id }} · {{ purchased.length }} 門課程 · 實付 {{ money(order.total) }}</p>
          </div>
        </div>
        <ul class="mt-6 divide-y divide-[#F0F2F5]">
          <li v-for="course in purchased" :key="course.id" class="flex items-center gap-4 py-3">
            <img :src="course.image" :alt="course.title" class="h-12 w-20 rounded-lg object-cover" />
            <p class="min-w-0 flex-1 truncate text-sm font-bold text-[#111]">{{ course.title }}</p>
            <router-link :to="{ name: 'courseDetail', params: { id: course.id } }"
              class="shrink-0 text-sm font-semibold text-[#3672B5] hover:underline">開始學習 →</router-link>
          </li>
        </ul>
        <div class="mt-6 flex flex-wrap gap-3">
          <router-link :to="{ name: 'schedule' }" class="btn">安排上課時間</router-link>
          <router-link :to="{ name: 'myCourses' }" class="btn btn-ghost">前往我的課程</router-link>
          <router-link :to="{ name: 'settings' }" class="btn btn-ghost">查看訂單紀錄</router-link>
        </div>
      </section>

      <template v-else>
      <h1 class="text-[32px] font-black tracking-[-0.64px] text-[#111]">確認訂單</h1>
      <p class="mt-1 text-sm text-[#666]">請確認以下課程內容，確認無誤後即可完成結帳</p>

      <!-- Empty state -->
      <div v-if="cartCount === 0" class="mt-16 flex flex-col items-center gap-4 text-center">
        <div class="flex size-20 items-center justify-center rounded-full bg-[#F0F2F5]">
          <i class="fa-solid fa-bag-shopping text-[32px] text-[#CCC]"></i>
        </div>
        <p class="text-lg font-bold text-[#555]">購物車是空的</p>
        <p class="text-sm text-[#666]">快去探索課程，找到適合你的學習路徑吧！</p>
        <button @click="router.push({ name: 'search' })"
          class="mt-2 rounded-lg bg-[#3672B5] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2d5f97] hover:shadow-lg">
          探索課程
        </button>
      </div>

      <!-- Cart contents -->
      <div v-else class="mt-8 flex flex-col gap-8 lg:flex-row">
        <!-- Left: Course list -->
        <div class="min-w-0 flex-1 space-y-4">
          <div class="rounded-xl border border-[#E4E6EA] bg-white">
            <div class="border-b border-[#E4E6EA] px-6 py-4">
              <h2 class="text-sm font-bold text-[#111]">已選課程 ({{ cartCount }})</h2>
            </div>
            <div class="divide-y divide-[#F0F2F5]">
              <div v-for="course in cartCourses" :key="course.id" class="flex items-center gap-4 px-4 py-4 md:px-6">
                <!-- Thumbnail -->
                <div class="size-16 shrink-0 overflow-hidden rounded-lg bg-[#F0F2F5]">
                  <img v-if="course.image" :src="course.image" :alt="course.title" class="size-full object-cover" />
                  <div v-else class="flex size-full items-center justify-center">
                    <i class="fa-solid fa-book text-[#CCC]"></i>
                  </div>
                </div>
                <!-- Info -->
                <div class="flex-1 min-w-0">
                  <p class="truncate text-sm font-bold text-[#111]">{{ course.title }}</p>
                  <p class="mt-0.5 text-xs text-[#666]">{{ course.provider || '學易點 官方' }}</p>
                </div>
                <p class="shrink-0 text-right text-sm font-extrabold text-[#111]">{{ money(course.priceValue) }}
                  <s v-if="course.priceValue < getCourse(course.id).priceValue" class="block text-[11px] font-normal text-[#777]">{{ money(getCourse(course.id).priceValue) }}</s>
                </p>
                <!-- Remove -->
                <button @click="remove(course)" :aria-label="`移除 ${course.title}`"
                  class="flex size-8 shrink-0 items-center justify-center rounded-full text-[#CCC] transition-colors hover:bg-[#FEE2E2] hover:text-[#EF4444]">
                  <i class="fa-solid fa-xmark text-[12px]"></i>
                </button>
              </div>
            </div>
          </div>

          <section class="rounded-xl border border-[#E4E6EA] bg-white p-5 md:p-6">
            <h2 class="text-sm font-bold text-[#111]">折價券</h2>
            <p v-if="!isLoggedIn" class="mt-2 text-[13px] text-[#666]">登入後可以使用成就折價券。</p>
            <p v-else-if="!coupons.length" class="mt-2 text-[13px] text-[#666]">目前沒有可用的折價券，<router-link :to="{ name: 'achievements' }" class="font-semibold text-[#3672B5] hover:underline">解鎖成就</router-link>就能獲得。</p>
            <div v-else class="mt-3 flex flex-col gap-2">
              <label v-for="c in [{ name: '', label: '不使用' }, ...coupons]" :key="c.name" class="flex items-center gap-3 rounded-lg border px-4 py-2.5 text-[13px]"
                :class="[(coupon?.name || '') === c.name ? 'border-[#3672B5] bg-[#EEF5FC]' : 'border-[#E4E6EA]', c.problem ? 'text-[#777]' : 'cursor-pointer text-[#222]']">
                <input type="radio" name="coupon" :checked="(coupon?.name || '') === c.name" :disabled="Boolean(c.problem)" class="accent-[#3672B5]" @change="couponName = c.name" />
                <b>{{ c.label }}</b>
                <span v-if="c.name" class="ml-auto text-right text-[12px]">{{ c.problem || `${formatDate(c.expiresAt)} 前有效` }}</span>
              </label>
            </div>
          </section>

          <section class="rounded-xl border border-[#E4E6EA] bg-white p-5 md:p-6">
            <h2 class="text-sm font-bold text-[#111]">付款方式</h2>
            <div class="mt-3 grid gap-2 sm:grid-cols-3">
              <label v-for="m in paymentMethods" :key="m.value" class="flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 text-[13px] font-semibold"
                :class="payment === m.value ? 'border-[#3672B5] bg-[#EEF5FC] text-[#1B3A5C]' : 'border-[#E4E6EA] text-[#444]'">
                <input v-model="payment" type="radio" name="payment" :value="m.value" class="accent-[#3672B5]" /><i :class="m.icon"></i>{{ m.label }}
              </label>
            </div>
          </section>
        </div>

        <!-- Right: Summary -->
        <div class="shrink-0 lg:w-[320px]">
          <div class="sticky top-24 space-y-4">
            <div class="rounded-xl border border-[#E4E6EA] bg-white p-6">
              <h3 class="text-sm font-bold text-[#111]">訂單摘要</h3>
              <div class="mt-4 space-y-3">
                <div class="flex items-center justify-between text-sm">
                  <span class="text-[#666]">小計 ({{ cartCount }} 門課程)</span>
                  <span class="text-[#111]">{{ money(totals.subtotal) }}</span>
                </div>
                <div class="flex items-center justify-between text-sm">
                  <span class="text-[#666]">平台優惠 (5%)</span>
                  <span class="text-[#0B7A55]">-{{ money(totals.platformDiscount) }}</span>
                </div>
                <div v-if="totals.couponDiscount" class="flex items-center justify-between text-sm">
                  <span class="text-[#666]">{{ coupon.label }}</span>
                  <span class="text-[#0B7A55]">-{{ money(totals.couponDiscount) }}</span>
                </div>
                <div class="border-t border-[#E4E6EA] pt-3">
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-bold text-[#111]">合計</span>
                    <span class="text-[24px] font-black tracking-[-0.48px] text-[#111]">{{ money(totals.total) }}</span>
                  </div>
                </div>
              </div>

              <button @click="confirmCheckout"
                class="mt-6 w-full rounded-lg bg-[#3672B5] py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2d5f97] hover:shadow-lg active:translate-y-0">
                {{ isLoggedIn ? '確認結帳' : '登入並結帳' }}
              </button>

              <p class="mt-3 text-center text-[11px] text-[#666]">
                <i class="fa-solid fa-circle-info mr-1"></i>
                示範環境，不會實際扣款
              </p>
            </div>

            <button @click="router.push({ name: 'search' })"
              class="w-full text-center text-sm font-medium text-[#3672B5] transition-colors hover:text-[#2d5f97]">
              ← 繼續選課
            </button>
          </div>
        </div>
      </div>
      </template>
    </main>

    <Footer />
  </div>
</template>
