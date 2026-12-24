<script setup>
import { computed, ref, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { useBottomBar } from '../../composables/useBottomBar.js'
import { useCart } from '../../composables/useCart.js'
import { nextTier, tierOf } from '../../utils/pricing.js'
import { money } from '../../utils/format.js'

const route = useRoute()
const { cartCourses, cartCount, totals, removeFromCart } = useCart()
const { purchasing } = useBottomBar()
const showDetail = ref(false)

/* 只在選課的頁面出現；結帳、上課、測驗時不擋畫面 */
const visible = computed(() => cartCount.value > 0 && ['home', 'search', 'courseDetail'].includes(route.name) && !route.query.quiz && !purchasing.value)
const tier = computed(() => tierOf(cartCount.value))
const next = computed(() => nextTier(cartCount.value))

watchEffect(() => {
  document.body.classList.toggle('has-cart-bar', visible.value)
  if (!visible.value) showDetail.value = false
})
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-400 ease-out" enter-from-class="translate-y-6 opacity-0"
      leave-active-class="transition duration-250 ease-in" leave-to-class="translate-y-6 opacity-0">
      <section v-if="visible" aria-label="已選的模組"
        class="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 max-sm:left-4 md:bottom-6 md:right-6" @keydown.esc="showDetail = false">
        <Transition enter-active-class="transition duration-250 ease-out" enter-from-class="translate-y-2 scale-95 opacity-0"
          leave-active-class="transition duration-200 ease-in" leave-to-class="translate-y-2 scale-95 opacity-0">
          <div v-if="showDetail" id="cart-detail"
            class="w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-2xl bg-[#1a1a1a] shadow-[0_16px_48px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.06)]">
            <div class="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <p class="text-[13px] font-semibold text-white/80">已選模組</p>
              <button aria-label="收合清單" @click="showDetail = false"
                class="flex size-8 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white">
                <i class="fa-solid fa-xmark text-[13px]"></i>
              </button>
            </div>
            <ul class="max-h-[240px] overflow-y-auto">
              <li v-for="c in cartCourses" :key="c.id" class="flex items-center gap-3 border-b border-white/5 px-5 py-2.5 last:border-0">
                <div class="min-w-0 flex-1">
                  <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="block truncate text-[13px] font-medium text-white/90 hover:underline">{{ c.title }}</router-link>
                  <p class="mt-0.5 text-[12px] text-white/60">{{ c.level }} · {{ c.hours }} 小時 · {{ c.price }}</p>
                </div>
                <button :aria-label="`移除「${c.title}」`" @click="removeFromCart(c.id)"
                  class="flex size-9 shrink-0 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-[#FF8A80]">
                  <i class="fa-solid fa-xmark text-[13px]"></i>
                </button>
              </li>
            </ul>
            <p v-if="next" class="border-t border-white/10 px-5 py-3 text-[12px] text-[#F5D87A]">
              再選 {{ next.count - cartCount }} 門，全部打 {{ next.label }}；任何課程都可以搭
            </p>
          </div>
        </Transition>

        <div class="flex w-full items-center overflow-hidden rounded-[14px] bg-[#111] pl-4 shadow-[0_16px_48px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.06)] md:pl-5">
          <button :aria-expanded="showDetail" aria-controls="cart-detail" class="flex min-h-[56px] items-center gap-3 pr-1 transition-opacity hover:opacity-80" @click="showDetail = !showDetail">
            <span class="relative">
              <i class="fa-solid fa-cart-shopping text-[20px] text-white"></i>
              <span class="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[11px] font-extrabold leading-none text-[#111]">{{ cartCount }}</span>
            </span>
            <span class="whitespace-nowrap text-[12px] font-medium text-white/80 max-sm:sr-only">已選擇 {{ cartCount }} 個模組</span>
            <i class="fa-solid fa-chevron-down text-[11px] text-white/60 transition-transform duration-200" :class="!showDetail && 'rotate-180'"></i>
          </button>
          <span class="mx-2 h-8 w-px bg-white/10 md:mx-4"></span>
          <p class="mr-auto whitespace-nowrap leading-tight">
            <span class="flex items-baseline gap-1.5">
              <span class="text-[12px] text-white/70 max-sm:hidden">總計</span>
              <span class="text-[18px] font-black leading-none tracking-tight text-white md:text-[22px]">{{ money(totals.total) }}</span>
            </span>
            <span v-if="tier" class="mt-1 block text-[11px] text-[#F5D87A] sm:hidden">已打 {{ tier.label }}</span>
          </p>
          <span v-if="tier" class="ml-2 rounded bg-[#F5D87A]/15 px-1.5 py-1 text-[11px] font-bold leading-none text-[#F5D87A] max-sm:hidden">{{ tier.label }}</span>
          <span class="mx-2 h-8 w-px bg-white/10 md:mx-4"></span>
          <router-link :to="{ name: 'checkout' }"
            class="mr-2 flex shrink-0 items-center gap-2 rounded-[9px] bg-white px-4 py-2.5 text-[14px] font-extrabold text-[#111] transition-all duration-150 hover:bg-[#F3F4F6] active:scale-[0.97] md:px-5">
            前往結帳<i class="fa-solid fa-chevron-right text-[12px]"></i>
          </router-link>
        </div>
      </section>
    </Transition>
  </Teleport>
</template>
