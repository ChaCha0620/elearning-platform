<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCart } from '../../composables/useCart.js'

const router = useRouter()
const { cartCourses, cartCount, removeFromCart } = useCart()
const showDetail = ref(false)

const totalPrice = computed(() => cartCourses.value.reduce((sum, c) => sum + c.priceValue, 0).toLocaleString())

/* 只在選課的頁面出現；結帳、上課、測驗時不擋畫面 */
const visible = computed(() => cartCount.value > 0 && ['home', 'search'].includes(router.currentRoute.value.name))


function toggleDetail() {
  showDetail.value = !showDetail.value
}
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-400 ease-out" enter-from-class="opacity-0 translate-y-6"
      enter-to-class="opacity-100 translate-y-0" leave-active-class="transition duration-250 ease-in"
      leave-from-class="opacity-100 translate-y-0" leave-to-class="opacity-0 translate-y-6">
      <div v-if="visible" class="fixed bottom-[76px] right-4 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-3">
        <!-- 展開的課程清單 -->
        <Transition enter-active-class="transition duration-250 ease-out"
          enter-from-class="opacity-0 translate-y-2 scale-95" enter-to-class="opacity-100 translate-y-0 scale-100"
          leave-active-class="transition duration-200 ease-in" leave-from-class="opacity-100 translate-y-0 scale-100"
          leave-to-class="opacity-0 translate-y-2 scale-95">
          <div v-if="showDetail"
            class="w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl bg-[#1a1a1a] shadow-[0_16px_48px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.06)]">
            <div class="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <p class="text-[13px] font-semibold text-white/70">已選課程</p>
              <button @click="showDetail = false"
                class="flex size-6 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white/70">
                <i class="fa-solid fa-xmark text-[12px]"></i>
              </button>
            </div>
            <div class="max-h-[240px] overflow-y-auto">
              <div v-for="c in cartCourses" :key="c.id"
                class="flex items-center gap-3 border-b border-white/5 px-5 py-3 last:border-0">
                <div class="flex-1 min-w-0">
                  <p class="truncate text-[13px] font-medium text-white/90">{{ c.title }}</p>
                  <p class="mt-0.5 text-[12px] text-white/70">{{ c.price }}</p>
                </div>
                <button @click="removeFromCart(c.id)"
                  aria-label="移除課程" class="flex size-7 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-red-400">
                  <i class="fa-solid fa-xmark text-[12px]"></i>
                </button>
              </div>
            </div>
          </div>
        </Transition>

        <!-- 浮動購物車列 -->
        <div
          class="flex items-center gap-0 overflow-hidden rounded-[14px] bg-[#111] pl-5 shadow-[0_16px_48px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.06)]">
          <!-- 購物車圖標 + 已選模組 -->
          <button @click="toggleDetail" aria-label="查看已選課程" class="flex items-center gap-3 py-3 pr-1 transition-colors hover:opacity-80">
            <div class="relative">
              <i class="fa-solid fa-cart-shopping text-[20px] text-white"></i>
              <span
                class="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-[#F59E0B] text-[11px] font-extrabold text-white">
                {{ cartCount }}
              </span>
            </div>
            <span class="text-[12px] font-medium text-white/70 whitespace-nowrap max-sm:hidden">已選擇 {{ cartCount }} 門課程</span>
            <i class="fa-solid fa-chevron-down text-[11px] text-white/70 transition-transform duration-200"
              :class="showDetail ? 'rotate-180' : ''"></i>
          </button>

          <!-- 分隔線 -->
          <div class="mx-2 h-8 w-px md:mx-4 bg-white/10"></div>

          <!-- 總計 -->
          <div class="flex items-baseline gap-1.5 whitespace-nowrap">
            <span class="text-[12px] text-white/70 max-sm:hidden">總計</span>
            <span class="text-[18px] md:text-[22px] font-black leading-none tracking-tight text-white">NT${{ totalPrice }}</span>
          </div>

          <!-- 分隔線 -->
          <div class="mx-2 h-8 w-px md:mx-4 bg-white/10"></div>

          <!-- 前往結帳 -->
          <button @click="router.push({ name: 'checkout' })"
            class="mr-2 flex items-center gap-2 rounded-[9px] bg-white px-4 py-2.5 text-[14px] md:px-5 font-extrabold text-[#111] transition-all duration-150 hover:bg-[#F3F4F6] active:scale-[0.97]">
            前往結帳
            <i class="fa-solid fa-chevron-right text-[12px]"></i>
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
