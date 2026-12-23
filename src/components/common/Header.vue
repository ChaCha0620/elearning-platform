<script setup>
import { useRoute, useRouter } from 'vue-router'
import CatMark from './CatMark.vue'
import SearchBox from './SearchBox.vue'
import UserMenu from './UserMenu.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useCart } from '../../composables/useCart.js'
import { useLogin } from '../../composables/useLogin.js'

defineProps({
  keyword: { type: String, default: '' },
  /** 上課頁的內容較寬，頁首跟著對齊 */
  wide: Boolean
})
const emit = defineEmits(['search'])

const router = useRouter()
const route = useRoute()
const { isLoggedIn } = useAuth()
const { cartCount } = useCart()
const { openLogin } = useLogin()

function handleSearch(value) {
  if (!value.trim()) return
  if (router.currentRoute.value.name === 'search') emit('search', value)
  else router.push({ name: 'search', query: { q: value } })
}

const links = [
  { label: '課程', to: { name: 'search' }, on: () => ['search', 'courseDetail'].includes(route.name) },
  { label: '方向測驗', to: { name: 'home', query: { quiz: 1 } }, on: () => Boolean(route.query.quiz) },
  { label: '學習中心', to: { name: 'overview' }, on: () => route.matched[0]?.path === '/dashboard' }
]
</script>

<template>
  <header class="no-print fixed inset-x-0 top-0 z-30 border-b border-line bg-white">
    <div :class="wide && '!max-w-[1440px]'" class="wrap flex h-16 items-center gap-2 md:gap-8">
      <router-link :to="{ name: 'home' }" class="mr-auto flex shrink-0 items-center gap-2 font-title text-h3 font-bold md:mr-0">
        <CatMark class="h-8 w-auto" />學易點
      </router-link>

      <nav aria-label="主要導覽" class="hidden h-full items-stretch gap-6 md:flex">
        <router-link v-for="l in links" :key="l.label" :to="l.to" :aria-current="l.on() ? 'page' : undefined"
          class="flex items-center border-b-[3px] border-t-[3px] border-t-transparent text-ui transition-colors"
          :class="l.on() ? 'border-b-ink font-bold' : 'border-b-transparent text-ink-2 hover:text-ink'">{{ l.label }}</router-link>
      </nav>

      <div class="ml-auto hidden w-full max-w-[340px] min-w-0 md:block"><SearchBox :keyword="keyword" @submit="handleSearch" /></div>

      <div class="flex shrink-0 items-center gap-1">
        <router-link :to="{ name: 'search', query: { all: 1, focus: 1 } }" aria-label="搜尋課程" class="icon-btn md:hidden"><i class="fa-solid fa-magnifying-glass"></i></router-link>
        <router-link :to="{ name: 'checkout' }" :aria-label="`購物車，${cartCount} 門課程`" class="icon-btn relative">
          <i class="fa-solid fa-bag-shopping"></i>
          <span v-if="cartCount > 0" class="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-note font-bold leading-none text-white ring-2 ring-white">{{ cartCount }}</span>
        </router-link>
        <button v-if="!isLoggedIn" type="button" class="btn btn-ghost ml-1 !px-4" @click="openLogin()">登入</button>
        <UserMenu v-else />
      </div>
    </div>
  </header>
</template>
