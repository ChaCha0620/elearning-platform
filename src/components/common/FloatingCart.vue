<script setup>
import { computed, ref, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import CourseArt from './CourseArt.vue'
import { useBottomBar } from '../../composables/useBottomBar.js'
import { useCart } from '../../composables/useCart.js'
import { nextTier, tierOf } from '../../utils/pricing.js'
import { money } from '../../utils/format.js'

const route = useRoute()
const { cartCourses, cartCount, totals, removeFromCart } = useCart()
const { purchasing, checkoutInView } = useBottomBar()
const showDetail = ref(false)

/* 只在選課的頁面出現；結帳、上課、測驗時不擋畫面 */
const visible = computed(() => cartCount.value > 0 && ['home', 'search', 'courseDetail'].includes(route.name) && !route.query.quiz && !purchasing.value && !checkoutInView.value)
const tier = computed(() => tierOf(cartCount.value))
const next = computed(() => nextTier(cartCount.value))

watchEffect(() => {
  document.body.classList.toggle('has-cart-bar', visible.value)
  if (!visible.value) showDetail.value = false
})
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-500 ease-(--ease-spring)" enter-from-class="translate-y-24 opacity-0"
      leave-active-class="transition duration-250 ease-in" leave-to-class="translate-y-10 opacity-0">
      <section v-if="visible" aria-label="已選的模組"
        class="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 max-sm:left-4 md:bottom-6 md:right-6" @keydown.esc="showDetail = false">
        <Transition enter-active-class="transition duration-300 ease-(--ease-out) origin-bottom-right" enter-from-class="translate-y-3 scale-95 opacity-0"
          leave-active-class="transition duration-150 ease-in origin-bottom-right" leave-to-class="translate-y-2 scale-95 opacity-0">
          <div v-if="showDetail" id="cart-detail" class="w-[min(400px,calc(100vw-32px))] overflow-hidden rounded-[24px] bg-white shadow-xl">
            <div class="flex items-center justify-between px-5 pb-2 pt-4">
              <h2 class="text-[18px] text-ink">已選模組</h2>
              <button type="button" aria-label="收合清單" class="icon-btn -mr-2 size-9! text-[16px]!" @click="showDetail = false"><AppIcon name="x" /></button>
            </div>
            <TransitionGroup name="list" tag="ul" class="relative max-h-[280px] overflow-y-auto px-3 pb-2 [scrollbar-width:thin]">
              <li v-for="c in cartCourses" :key="c.id" class="flex items-center gap-3 rounded-2xl p-2 hover:bg-page">
                <CourseArt :course="c" kind="thumb" class="h-12 w-[76px] shrink-0 rounded-xl" />
                <div class="min-w-0 flex-1">
                  <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="block truncate font-display text-[15px] text-ink hover:underline">{{ c.title }}</router-link>
                  <p class="mt-0.5 text-[13px] text-mute">{{ c.level }}・{{ c.hours }} 小時・{{ c.price }}</p>
                </div>
                <button type="button" :aria-label="`移除「${c.title}」`" class="icon-btn size-9! text-[15px]! hover:bg-bad-soft! hover:text-bad!" @click="removeFromCart(c.id)"><AppIcon name="x" /></button>
              </li>
            </TransitionGroup>
            <p v-if="next" class="flex items-center gap-2 bg-warn-soft px-5 py-3 text-[14px] text-ink"><AppIcon name="tag" class="text-warn" />再選 {{ next.count - cartCount }} 門，全部打 {{ next.label }}；任何課程都可以搭</p>
          </div>
        </Transition>

        <div class="flex w-full items-center gap-2 rounded-[24px] bg-ink p-2 pl-4 text-white shadow-xl md:gap-4 md:pl-5">
          <button type="button" :aria-expanded="showDetail" aria-controls="cart-detail" class="group flex min-h-12 items-center gap-3 rounded-xl" @click="showDetail = !showDetail">
            <span class="relative grid size-8 place-items-center"><AppIcon name="bag" class="text-[24px]" />
              <span :key="cartCount" class="pop absolute -right-2 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1 font-display text-[13px] leading-none text-ink">{{ cartCount }}</span>
            </span>
            <span class="whitespace-nowrap text-[14px] text-white/85 max-sm:sr-only">已選擇 {{ cartCount }} 個模組</span>
            <AppIcon name="caret-down" class="text-[13px] text-white/70 transition-transform duration-300" :class="!showDetail && 'rotate-180'" />
          </button>
          <p class="mr-auto flex items-center gap-2 whitespace-nowrap">
            <span class="sr-only">總計</span>
            <span class="font-display text-[22px] leading-none md:text-[26px]">{{ money(totals.total) }}</span>
            <span v-if="tier" class="rounded-full bg-sun px-2 py-1 font-display text-[13px] leading-none text-ink">{{ tier.label }}</span>
          </p>
          <router-link :to="{ name: 'checkout' }" class="btn btn-light shrink-0">前往結帳<AppIcon name="arrow-right" class="max-sm:hidden" /></router-link>
        </div>
      </section>
    </Transition>
  </Teleport>
</template>

<style scoped>
.pop { animation: pop 0.45s var(--ease-spring); }
@keyframes pop { from { transform: scale(0.3); } }
</style>
