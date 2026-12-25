<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CatArt from '../components/common/CatArt.vue'
import CourseArt from '../components/common/CourseArt.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import MiniCourse from '../components/common/MiniCourse.vue'
import { useAuth } from '../composables/useAuth.js'
import { useCart } from '../composables/useCart.js'
import { useFit } from '../composables/useFit.js'
import { useLogin } from '../composables/useLogin.js'
import { getCourse } from '../data/courses.js'
import { useCartStore } from '../stores/cart.js'
import { REFUND_DAYS, REFUND_PROGRESS, paymentMethods, useOrdersStore } from '../stores/orders.js'
import { useProfileStore } from '../stores/profile.js'
import { useRewardsStore } from '../stores/rewards.js'
import { inOrder, missingPrereqs, weeksFor } from '../utils/fit.js'
import { formatDate, money } from '../utils/format.js'
import { bundleTiers, calculateTotals, couponProblem, nextTier, tierOf } from '../utils/pricing.js'

const route = useRoute()
const { cartCourses, cartCount, removeFromCart, addToCart, isInCart } = useCart()
const { isLoggedIn } = useAuth()
const { openLogin } = useLogin()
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
  .map((c) => ({ ...c, problem: couponProblem(c, subtotal.value), saves: calculateTotals(prices.value, c).couponDiscount })))
/* 有兩張以上能用時，標出折最多的一張；要不要現在用由使用者決定 */
const best = computed(() => {
  const usable = coupons.value.filter((c) => !c.problem).sort((a, b) => b.saves - a.saves)
  return usable.length > 1 && usable[0].saves > usable[1].saves ? usable[0].name : ''
})
const picked = computed(() => coupons.value.find((c) => c.name === cart.coupon) || null)
const coupon = computed(() => (picked.value?.problem ? null : picked.value))
const isPicked = (c) => coupon.value?.name === c.name
const totals = computed(() => calculateTotals(prices.value, coupon.value))
const tier = computed(() => tierOf(cartCount.value))
const next = computed(() => nextTier(cartCount.value))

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
  <div class="flex min-h-screen flex-col bg-page pt-20">
    <Header />

    <main class="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-4 pt-6 md:px-6 md:pt-8">
      <!-- 完成：接著排進課表 -->
      <section v-if="order" class="mx-auto max-w-[720px]">
        <div class="relative overflow-hidden rounded-[32px] bg-ok-soft px-6 pb-8 pt-4 text-center md:px-10">
          <CatArt pose="happy" class="arrive mx-auto mb-3 w-[230px]" />
          <h1 class="mt-1 text-[36px] leading-[1.25] text-ink md:text-[46px]">購買完成</h1>
          <p class="mt-2 text-[16px] text-body"><span class="inline-block">訂單 {{ order.id }}</span><span class="max-sm:hidden">・</span><span class="inline-block">{{ purchased.length }} 門課程・實付 {{ money(order.total) }}</span></p>
          <p class="mx-auto mt-5 max-w-[400px] text-[16px] leading-[1.65] text-ink"><span class="inline-block">把課排進你每週有空的時間，</span><span class="inline-block">比較容易持續下去。</span></p>
          <div class="mt-4 flex flex-wrap justify-center gap-3">
            <router-link :to="{ name: 'schedule', query: { plan: order.items.map((i) => i.id).join() } }" class="btn btn-primary btn-lg max-sm:w-full"><AppIcon name="clock" />安排學習時間</router-link>
            <router-link :to="{ name: 'myCourses' }" class="btn btn-light btn-lg max-sm:w-full">看已購課程</router-link>
          </div>
        </div>
        <ul class="mt-6 grid gap-3">
          <li v-for="course in purchased" :key="course.id"><MiniCourse :course="course" :note="`${course.level}・${course.hours} 小時`"><span class="dot-link pointer-events-none shrink-0 max-sm:hidden">開始學習</span></MiniCourse></li>
        </ul>
        <p class="mt-6 text-center text-[15px] text-body">{{ REFUND_DAYS }} 天鑑賞期：發現不適合，進度 {{ REFUND_PROGRESS }}% 以內都能在<router-link :to="{ name: 'settings', hash: '#orders' }" class="font-semibold text-brand-deep underline underline-offset-4">訂單紀錄</router-link>退課。</p>
      </section>

      <template v-else>
        <h1 class="page-title">確認訂單</h1>

        <section v-if="!cartCount" class="mx-auto max-w-[520px] pb-6 text-center">
          <CatArt pose="plate" class="mx-auto mb-3 w-[270px]" />
          <p class="font-display text-[24px] text-ink">購物車是空的</p>
          <p v-if="picked" class="mt-3 inline-flex items-center gap-2 rounded-full bg-sun px-5 py-2.5 text-[15px] font-semibold text-ink"><AppIcon name="ticket" class="text-[19px]" />已選用「{{ picked.label }}」，選好課程後結帳時會自動套用</p>
          <p v-else class="mt-1.5 text-[16px] text-body">快去探索課程，挑出適合你的模組吧！</p>
          <div><router-link :to="{ name: 'search' }" class="btn btn-primary btn-lg mt-6">探索課程</router-link></div>
        </section>

        <div v-else class="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          <div class="grid gap-6">
            <!-- 課程照學習順序連成一條線 -->
            <section class="panel">
              <div class="flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 class="panel-title">已選課程（{{ cartCount }}）</h2>
                <p class="text-[14px] text-mute">依學習順序排列</p>
              </div>
              <TransitionGroup name="list" tag="ul" class="relative mt-4">
                <li v-for="(course, i) in rows" :key="course.id" class="relative flex items-center gap-3 bg-white pb-4 last:pb-0 md:gap-4">
                  <span v-if="i < rows.length - 1" class="absolute bottom-[-26px] left-[14px] top-1/2 w-1 bg-brand" aria-hidden="true"></span>
                  <span class="relative grid size-8 shrink-0 place-items-center rounded-full bg-brand font-display text-[15px] text-white" aria-hidden="true">{{ i + 1 }}</span>
                  <CourseArt :course="course" kind="thumb" class="h-[72px] w-[115px] shrink-0 rounded-[16px] max-sm:h-14 max-sm:w-[76px]" />
                  <div class="min-w-0 flex-1">
                    <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="font-display text-[17px] leading-[1.4] text-ink underline-offset-4 hover:underline max-sm:text-[16px]">{{ course.title }}</router-link>
                    <p class="mt-0.5 text-[14px] leading-[1.5] text-mute">{{ course.level }}・{{ course.hours }} 小時<span class="max-sm:hidden">・{{ course.instructor }}</span><b class="block font-semibold text-ink sm:hidden">{{ course.price }}</b></p>
                  </div>
                  <p class="shrink-0 font-display text-[18px] text-ink max-sm:hidden">{{ course.price }}</p>
                  <button type="button" :aria-label="`移除「${course.title}」`" class="icon-btn -mr-2 shrink-0 hover:bg-bad-soft! hover:text-bad!" @click="removeFromCart(course.id)"><AppIcon name="x" class="text-[16px]" /></button>
                </li>
              </TransitionGroup>
              <p class="mt-5 flex items-center gap-2.5 rounded-[16px] bg-brand-soft px-4 py-3 text-[15px] leading-[1.6] text-ink"><AppIcon name="clock" class="shrink-0 text-[22px] text-brand" /><span>共 {{ hours }} 小時。<span class="whitespace-nowrap">以你每週 {{ profile.weeklyGoal }} 小時來算，</span><wbr /><span class="whitespace-nowrap">約 {{ weeksFor(hours, profile.weeklyGoal) }} 週上完</span></span></p>
            </section>

            <section v-if="missing.length" class="rounded-[24px] bg-warn-soft p-5 md:p-7">
              <h2 class="flex items-center gap-2 font-display text-[18px] text-warn"><AppIcon name="warning-circle-fill" class="text-[22px]" />上這些課之前，建議先會</h2>
              <ul class="mt-4 grid gap-3">
                <li v-for="m in missing" :key="m.id" class="flex flex-wrap items-center gap-3 rounded-[20px] bg-white p-2 pr-4">
                  <CourseArt :course="m" kind="thumb" class="h-14 w-[88px] shrink-0 rounded-[14px]" />
                  <p class="min-w-0 flex-1 basis-[150px] font-display text-[16px] leading-[1.4] text-ink">{{ m.title }}<span class="block font-sans text-[14px] text-mute">{{ m.level }}・{{ m.price }}</span></p>
                  <span class="flex gap-2 max-sm:w-full max-sm:pb-1 max-sm:*:flex-1">
                    <button type="button" class="btn btn-sm" @click="addToCart(m.id)">一起加入</button>
                    <button type="button" class="btn btn-ghost btn-sm" @click="profile.toggleKnown(m.id)">我已經會了</button>
                  </span>
                </li>
              </ul>
            </section>

            <section class="panel">
              <h2 class="panel-title">折價券</h2>
              <p v-if="!isLoggedIn" class="mt-1.5 text-[15px] text-body">登入後可以使用成就折價券。</p>
              <p v-else-if="!coupons.length" class="mt-1.5 text-[15px] text-body">目前沒有可用的折價券，<router-link :to="{ name: 'achievements' }" class="font-semibold text-brand-deep underline underline-offset-4">解鎖成就</router-link>就能獲得。</p>
              <div v-else class="mt-4 grid gap-3 sm:grid-cols-2">
                <label v-for="c in coupons" :key="c.name" class="ticket min-h-[68px] transition-[background-color,transform] duration-200 has-focus-visible:bg-ink! has-focus-visible:text-white"
                  :class="[isPicked(c) ? 'bg-sun text-ink' : c.problem ? 'bg-sunken text-mute' : 'bg-warn-soft text-ink', !c.problem && 'cursor-pointer hover:scale-[1.02]']">
                  <input type="radio" name="coupon" class="sr-only" :checked="isPicked(c)" :disabled="Boolean(c.problem)" @change="cart.coupon = c.name" />
                  <span class="min-w-0 flex-1 pr-2"><b class="block font-display text-[16px] font-normal leading-[1.35]">{{ c.label }}</b><span class="block text-[14px] leading-[1.45]">{{ c.problem || `這次折 ${money(c.saves)}${best === c.name ? '，折最多' : ''}` }}</span><span v-if="!c.problem" class="block text-[13px] leading-[1.45]">{{ formatDate(c.expiresAt) }} 前有效</span></span>
                  <span><AppIcon :name="isPicked(c) ? 'check' : 'ticket'" class="text-[22px]" /></span>
                </label>
                <label class="flex min-h-[68px] cursor-pointer items-center gap-2.5 rounded-[16px] border-[3px] border-dotted px-4 text-[15px] transition-colors has-focus-visible:border-solid" :class="coupon ? 'border-line-strong text-body hover:border-ink' : 'border-ink font-semibold text-ink'">
                  <input type="radio" name="coupon" class="sr-only" :checked="!coupon" @change="cart.coupon = ''" /><AppIcon v-if="!coupon" name="check" />不使用
                </label>
              </div>
            </section>

            <section class="panel">
              <h2 class="panel-title">付款方式</h2>
              <div class="mt-4 grid grid-cols-3 gap-3">
                <label v-for="m in paymentMethods" :key="m.value" class="grid cursor-pointer justify-items-center gap-2 rounded-[18px] border-2 px-2 py-4 text-center font-display text-[15px] transition-[background-color,border-color,scale] duration-200 active:scale-[0.97] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand" :class="payment === m.value ? 'border-brand bg-brand-soft text-ink' : 'border-line text-body hover:border-line-strong'">
                  <input v-model="payment" type="radio" name="payment" :value="m.value" class="sr-only" /><AppIcon :name="m.icon" class="text-[30px]" :class="payment === m.value && 'text-brand'" />{{ m.label }}
                </label>
              </div>
            </section>
          </div>

          <!-- 訂單摘要：像一張收據 -->
          <aside class="lg:sticky lg:top-24">
            <div class="receipt bg-white px-6 pb-9 pt-6">
              <h2 class="panel-title">訂單摘要</h2>

              <!-- 選越多門折越多：點連到目前的折扣 -->
              <ol class="mt-4 grid grid-cols-4" aria-label="組合優惠">
                <li v-for="(t, i) in bundleTiers" :key="t.count" class="tier" :class="cartCount >= t.count && 'on'" :aria-current="tier === t ? 'true' : undefined">
                  <span class="tier-dot"><AppIcon v-if="cartCount >= t.count" name="check" /></span>
                  <b class="font-display text-[15px] font-normal" :class="tier === t ? 'text-ink' : 'text-mute'">{{ t.label }}</b>
                  <span class="text-[13px] text-mute">{{ t.count }} 門{{ i === bundleTiers.length - 1 ? '以上' : '' }}</span>
                </li>
              </ol>
              <p v-if="next" class="mt-3 text-center text-[14px] font-semibold text-warn">再選 {{ next.count - cartCount }} 門，全部打 {{ next.label }}</p>

              <dl class="mt-5 grid gap-3 border-t-2 border-dotted border-line-strong pt-5 text-[15px]">
                <div class="flex justify-between"><dt class="text-body">小計（{{ cartCount }} 門課程）</dt><dd class="text-ink">{{ money(totals.subtotal) }}</dd></div>
                <div class="flex justify-between"><dt class="text-body">組合優惠 {{ tier.label }}</dt><dd class="font-semibold text-ok">-{{ money(totals.bundleDiscount) }}</dd></div>
                <div v-if="totals.couponDiscount" class="flex justify-between"><dt class="text-body">{{ coupon.label }}</dt><dd class="font-semibold text-ok">-{{ money(totals.couponDiscount) }}</dd></div>
                <div class="flex items-end justify-between border-t-2 border-dotted border-line-strong pt-4"><dt class="font-display text-[17px] text-ink">合計</dt><dd class="font-display text-[34px] leading-none text-ink">{{ money(totals.total) }}</dd></div>
              </dl>

              <button type="button" class="btn btn-primary btn-lg mt-6 w-full" @click="confirmCheckout">{{ isLoggedIn ? '確認結帳' : '登入並結帳' }}</button>
              <p class="mt-3 flex items-center justify-center gap-1.5 text-[14px] text-mute"><AppIcon name="lock-simple-fill" />示範環境，不會實際扣款</p>
              <p class="mt-3 border-t-2 border-dotted border-line-strong pt-3 text-[14px] leading-[1.6] text-body"><b class="font-semibold text-ink">{{ REFUND_DAYS }} 天鑑賞期</b>：進度 {{ REFUND_PROGRESS }}% 以內都能退課，依實付金額退回</p>
            </div>
            <router-link :to="{ name: 'search' }" class="dot-link mx-auto mt-1 flex! w-fit">繼續選課</router-link>
          </aside>
        </div>
      </template>
    </main>

    <Footer />
  </div>
</template>

<style scoped>
.arrive { animation: arrive 0.7s var(--ease-spring) both; }
@keyframes arrive { from { opacity: 0; transform: translateY(50px) scale(0.7); } }

/* 收據：下緣是撕下來的鋸齒 */
.receipt { border-radius: 24px 24px 0 0; filter: drop-shadow(0 2px 5px rgb(16 35 61 / 0.09)); mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 18px 100%; }

.tier { position: relative; display: grid; justify-items: center; line-height: 1.4; }
.tier + .tier::before { position: absolute; top: 12px; right: 50%; width: 100%; height: 6px; background: var(--color-track); transition: background-color 0.3s; content: ''; }
.tier.on + .tier.on::before { background: var(--color-sun); }
.tier-dot { position: relative; z-index: 1; display: grid; width: 30px; height: 30px; place-items: center; margin-bottom: 6px; }
.tier-dot::before { grid-area: 1 / 1; width: 16px; height: 16px; border-radius: 99px; background: var(--color-line-strong); transition: scale 0.4s var(--ease-spring), background-color 0.3s; content: ''; }
.tier.on .tier-dot::before { scale: 1.6; background: var(--color-sun); }
.tier-dot .icon { position: relative; grid-area: 1 / 1; font-size: 14px; color: var(--color-ink); }
</style>
