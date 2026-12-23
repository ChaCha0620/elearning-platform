<script setup>
import StationCode from '../components/common/StationCode.vue'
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
const pendingCoupon = computed(() => coupons.value.find((c) => c.name === couponName.value))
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
  <div class="flex min-h-screen flex-col pt-16">
    <Header />
    <main class="wrap flex-1 pb-24 pt-8 md:pt-14">
      <!-- 完成 -->
      <section v-if="order" class="mx-auto max-w-[720px]">
        <h1 class="page-title">購買完成</h1>
        <p class="page-desc">訂單 {{ order.id }}，{{ purchased.length }} 門課程，實付 {{ money(order.total) }}。</p>
        <div class="mt-6 flex flex-wrap gap-3">
          <router-link :to="{ name: 'coursePlayer', params: { id: purchased[0].id } }" class="btn btn-lg">開始上第一門課</router-link>
          <router-link :to="{ name: 'schedule' }" class="btn btn-ghost btn-lg">安排上課時間</router-link>
        </div>
        <ul class="mt-10 divide-y divide-line border-y border-line">
          <li v-for="course in purchased" :key="course.id" class="flex items-center gap-4 py-4">
            <StationCode :course-id="course.id" />
            <b class="min-w-0 flex-1">{{ course.title }}</b>
            <router-link :to="{ name: 'coursePlayer', params: { id: course.id } }" class="link shrink-0">開始上課</router-link>
          </li>
        </ul>
      </section>

      <!-- 空的 -->
      <section v-else-if="cartCount === 0">
        <h1 class="page-title">購物車是空的</h1>
        <p class="page-desc">{{ pendingCoupon ? `已選好「${pendingCoupon.label}」，挑好課程後會自動套用。` : '加入課程後，會在這裡計算金額。' }}</p>
        <router-link :to="{ name: 'search' }" class="btn btn-lg mt-6">探索課程</router-link>
      </section>

      <template v-else>
        <h1 class="page-title">結帳</h1>
        <div class="mt-6 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div class="space-y-12">
            <section :aria-label="`已選課程 ${cartCount} 門`">
              <ul class="divide-y divide-line border-y border-line">
                <li v-for="course in cartCourses" :key="course.id" class="flex items-center gap-3 py-4 sm:gap-4">
                  <StationCode :course-id="course.id" />
                  <div class="min-w-0 flex-1">
                    <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="font-bold hover:underline">{{ course.title }}</router-link>
                    <p class="text-note text-ink-3">{{ getCourse(course.id).level }}・{{ getCourse(course.id).hours }} 小時</p>
                  </div>
                  <p class="shrink-0 text-right font-bold tabular-nums">{{ money(course.priceValue) }}
                    <s v-if="course.priceValue < getCourse(course.id).priceValue" class="block text-note font-normal text-ink-3">{{ money(getCourse(course.id).priceValue) }}</s>
                  </p>
                  <button type="button" :aria-label="`移除 ${course.title}`" class="icon-btn -mr-2 !text-ui text-ink-2" @click="remove(course)"><i class="fa-solid fa-xmark"></i></button>
                </li>
              </ul>
              <router-link :to="{ name: 'search' }" class="link mt-4 inline-block">繼續選課</router-link>
            </section>

            <section>
              <h2 class="section-title">折價券</h2>
              <p v-if="!isLoggedIn" class="mt-1 text-ink-2">登入後可以使用成就折價券。</p>
              <p v-else-if="!coupons.length" class="mt-1 text-ink-2">目前沒有可用的折價券，<router-link :to="{ name: 'achievements' }" class="link text-ink">解鎖成就</router-link>就能獲得。</p>
              <div v-else class="mt-3 grid gap-2.5">
                <label v-for="c in [{ name: '', label: '不使用' }, ...coupons]" :key="c.name" class="pick" :class="{ off: c.problem }">
                  <input type="radio" name="coupon" :checked="(coupon?.name || '') === c.name" :disabled="Boolean(c.problem)" @change="couponName = c.name" />
                  <b>{{ c.label }}</b><span v-if="c.name" class="ml-auto text-right text-note">{{ c.problem || `${formatDate(c.expiresAt)} 前有效` }}</span>
                </label>
              </div>
            </section>

            <section>
              <h2 class="section-title">付款方式</h2>
              <div class="mt-3 grid gap-2.5 sm:grid-cols-3">
                <label v-for="m in paymentMethods" :key="m.value" class="pick"><input v-model="payment" type="radio" name="payment" :value="m.value" /><b>{{ m.label }}</b></label>
              </div>
            </section>
          </div>

          <section aria-label="訂單摘要" class="rounded-xl bg-paper p-6 lg:sticky lg:top-24">
            <dl class="space-y-2">
              <div class="flex justify-between"><dt>{{ cartCount }} 門課程</dt><dd class="tabular-nums">{{ money(totals.subtotal) }}</dd></div>
              <div class="flex justify-between text-ok"><dt>平台優惠 5%</dt><dd class="tabular-nums">-{{ money(totals.platformDiscount) }}</dd></div>
              <div v-if="totals.couponDiscount" class="flex justify-between text-ok"><dt>{{ coupon.label }}</dt><dd class="tabular-nums">-{{ money(totals.couponDiscount) }}</dd></div>
              <div class="flex items-baseline justify-between border-t border-line-2 pt-4"><dt class="font-bold">合計</dt><dd class="font-title text-h1 font-bold tabular-nums">{{ money(totals.total) }}</dd></div>
            </dl>
            <button type="button" class="btn btn-lg mt-5 w-full" @click="confirmCheckout">{{ isLoggedIn ? '確認結帳' : '登入並結帳' }}</button>
            <p class="mt-3 text-center text-note text-ink-2">示範環境，不會實際扣款</p>
          </section>
        </div>
      </template>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.pick { display: flex; min-height: 56px; cursor: pointer; align-items: center; gap: 12px; border: 1px solid var(--color-line-2); border-radius: 8px; padding: 10px 16px; }
.pick input { width: 18px; height: 18px; }
.pick:has(:checked) { border-color: var(--color-ink); background: var(--color-sun-soft); box-shadow: inset 0 0 0 1px var(--color-ink); }
.pick.off { cursor: not-allowed; background: var(--color-paper); color: var(--color-ink-3); }
</style>
