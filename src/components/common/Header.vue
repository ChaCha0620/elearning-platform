<script setup>
import { useRouter } from 'vue-router'
import BaseButton from './BaseButton.vue'
import SearchBox from './SearchBox.vue'
import UserMenu from './UserMenu.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useCart } from '../../composables/useCart.js'
import { useLogin } from '../../composables/useLogin.js'

defineProps({ keyword: { type: String, default: '' } })
const emit = defineEmits(['search'])

const router = useRouter()
const { isLoggedIn } = useAuth()
const { cartCount } = useCart()
const { openLogin } = useLogin()

function handleSearch(value) {
  if (!value.trim()) return
  if (router.currentRoute.value.name === 'search') emit('search', value)
  else router.push({ name: 'search', query: { q: value } })
}
</script>

<template>
  <header class="no-print fixed inset-x-0 top-0 z-30 border-b border-[#D9DDE4] bg-[#F8F9FA]/95 backdrop-blur">
    <div class="mx-auto flex h-20 w-full max-w-[1440px] items-center justify-between gap-3 px-4 md:gap-6 md:px-10 lg:px-16">
      <router-link :to="{ name: 'home' }" class="flex shrink-0 items-center gap-2 text-[20px] font-extrabold tracking-[-0.8px] text-black">
        <img src="/image.png" alt="學易點 Logo" class="h-8 w-auto" />
        <span class="hidden sm:inline">學易點.</span>
      </router-link>

      <div class="w-full min-w-0 max-w-[471px]">
        <SearchBox :keyword="keyword" @submit="handleSearch" />
      </div>

      <nav class="flex shrink-0 items-center gap-3 md:gap-6 lg:gap-9">
        <router-link :to="{ name: 'search' }"
          class="hidden text-sm font-medium tracking-[0.14px] text-[#555555] md:inline transition-colors duration-200 hover:text-[#1B3A5C]">
          探索課程
        </router-link>
        <router-link :to="{ name: 'home', query: { quiz: 1 } }"
          class="hidden text-sm font-medium tracking-[0.14px] text-[#555555] transition-colors duration-200 hover:text-[#1B3A5C] lg:inline">
          方向測驗
        </router-link>
        <router-link v-if="isLoggedIn" :to="{ name: 'overview' }"
          class="hidden text-sm font-medium tracking-[0.14px] text-[#555555] transition-colors duration-200 hover:text-[#1B3A5C] lg:inline">
          學習中心
        </router-link>
        <!-- Shopping cart -->
        <router-link :to="{ name: 'checkout' }" :aria-label="`購物車，${cartCount} 門課程`"
          class="relative text-[#1B3A5C] transition-colors duration-200 hover:text-[#2d5f97]">
          <i class="fa-solid fa-bag-shopping text-[20px]"></i>
          <span v-if="cartCount > 0"
            class="absolute -right-2 -top-2 flex size-[18px] items-center justify-center rounded-full bg-[#E74C3C] text-[11px] font-bold leading-none text-white shadow-sm">
            {{ cartCount }}
          </span>
        </router-link>

        <!-- Logged-out: show login button -->
        <BaseButton v-if="!isLoggedIn" label="登入 / 註冊" variant="primary" size="md" @click="openLogin()" />

        <UserMenu v-else />
      </nav>
    </div>
  </header>
</template>
