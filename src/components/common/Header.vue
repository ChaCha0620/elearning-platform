<script setup>
import { useRouter } from 'vue-router'
import BaseButton from './BaseButton.vue'
import HeaderMenu from './HeaderMenu.vue'
import SearchBox from './SearchBox.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useCart } from '../../composables/useCart.js'
import { useLogin } from '../../composables/useLogin.js'
import { focusOn } from '../../utils/focus.js'

/*
 * 全站共用的頁首外框。插槽讓不同情境換掉中間的內容：
 *   start  Logo 左邊（課程頁的返回鈕）
 *   middle 搜尋列
 *   links  購物袋左邊的連結（學習中心換成課表、筆記、成就）
 */
defineProps({ keyword: { type: String, default: '' } })
const emit = defineEmits(['search'])

const router = useRouter()
const { isLoggedIn } = useAuth()
const { cartCount } = useCart()
const { openLogin } = useLogin()

/* 在首頁登入：先看到自己的課表；在其他頁登入就留在原地，不打斷正在看的東西 */
function login() {
  openLogin({ onSuccess: router.currentRoute.value.name === 'home' ? () => router.push({ name: 'schedule' }) : null })
}

const skip = () => focusOn(document.querySelector('main'))

function handleSearch(value) {
  if (!value.trim()) return
  if (router.currentRoute.value.name === 'search') emit('search', value)
  else router.push({ name: 'search', query: { q: value } })
}
</script>

<template>
  <header class="no-print fixed inset-x-0 top-0 z-30 border-b border-[#D9DDE4] bg-[#F8F9FA]">
    <!-- 用鍵盤的人第一次按 Tab 才會看到 -->
    <button type="button" class="sr-only focus:not-sr-only focus:absolute! focus:left-4! focus:top-5! focus:z-10 focus:rounded-lg focus:bg-[#1B3A5C]! focus:px-4! focus:py-2.5! focus:text-sm focus:font-semibold focus:text-white" @click="skip">跳到主要內容</button>
    <div class="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-3 px-4 md:gap-6 md:px-10 lg:px-16">
      <div class="flex shrink-0 items-center gap-3 md:gap-4">
        <slot name="start" />
        <router-link :to="{ name: 'home' }" aria-label="學易點首頁"
          class="flex shrink-0 items-center gap-2 text-[20px] font-extrabold tracking-[-0.8px] text-black">
          <img src="/image.png" alt="" class="h-8 w-auto" />
          <span class="hidden sm:inline">學易點.</span>
        </router-link>
      </div>

      <slot name="middle">
        <div class="w-full min-w-0 max-w-[471px]">
          <SearchBox :keyword="keyword" @submit="handleSearch" />
        </div>
      </slot>

      <nav aria-label="主選單" class="flex shrink-0 items-center gap-3 md:gap-5">
        <slot name="links">
          <router-link :to="{ name: 'search' }"
            class="hidden text-sm font-medium tracking-[0.14px] text-[#555] transition-colors duration-200 hover:text-[#1B3A5C] md:inline">探索課程</router-link>
          <router-link v-if="isLoggedIn" :to="{ name: 'schedule' }"
            class="hidden text-sm font-medium tracking-[0.14px] text-[#555] transition-colors duration-200 hover:text-[#1B3A5C] lg:inline">學習中心</router-link>
        </slot>

        <router-link :to="{ name: 'checkout' }" :aria-label="`購物車，${cartCount} 門課程`"
          class="relative grid size-9 place-items-center text-[#1B3A5C] transition-colors duration-200 hover:text-[#2d5f97]">
          <i class="fa-solid fa-bag-shopping text-[20px]"></i>
          <span v-if="cartCount > 0"
            class="absolute -right-0.5 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#C93A2B] px-1 text-[11px] font-bold leading-none text-white shadow-sm">{{ cartCount }}</span>
        </router-link>

        <BaseButton v-if="!isLoggedIn" class="max-md:!hidden" label="登入 / 註冊" @click="login" />
        <HeaderMenu @login="login" />
      </nav>
    </div>
  </header>
</template>
