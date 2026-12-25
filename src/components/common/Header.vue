<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from './BaseButton.vue'
import DotNav from './DotNav.vue'
import HeaderMenu from './HeaderMenu.vue'
import SearchBox from './SearchBox.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useCart } from '../../composables/useCart.js'
import { useCompare } from '../../composables/useCompare.js'
import { useLogin } from '../../composables/useLogin.js'
import { useProfileStore } from '../../stores/profile.js'
import { focusOn } from '../../utils/focus.js'

/*
 * 全站共用的頁首：浮在內容上面的一條，捲動後才加上底色與陰影。插槽讓不同情境換掉中間的內容：
 *   start  Logo 左邊（課程頁的返回鈕）
 *   middle 搜尋列
 *   links  Logo 右邊的連結（課程頁換成自己的功能）
 */
defineProps({ keyword: { type: String, default: '' } })
const emit = defineEmits(['search'])

const router = useRouter()
const { isLoggedIn } = useAuth()
const { cartCount } = useCart()
const { openLogin } = useLogin()
const { openCompare } = useCompare()
const profile = useProfileStore()

const links = computed(() => [
  { label: '探索課程', to: { name: 'search' } },
  { label: '講師', to: { name: 'instructors' }, paths: ['/instructors'] },
  { label: '潛力測驗', to: { name: 'home', query: { quiz: 1 } }, passive: true },
  ...(isLoggedIn.value ? [{ label: '學習中心', to: { name: 'schedule' }, paths: ['/dashboard', '/all-notes'] }] : [])
])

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

const scrolled = ref(false)
const onScroll = () => { scrolled.value = window.scrollY > 12 }
onMounted(() => { onScroll(); addEventListener('scroll', onScroll, { passive: true }) })
onBeforeUnmount(() => removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="site-header no-print pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3 md:px-6">
    <!-- 用鍵盤的人第一次按 Tab 才會看到 -->
    <button type="button" class="pointer-events-auto sr-only focus:not-sr-only focus:absolute! focus:left-8! focus:top-5! focus:z-10 focus:rounded-lg focus:bg-navy! focus:px-4! focus:py-2.5! focus:text-sm focus:font-semibold focus:text-white" @click="skip">跳到主要內容</button>
    <div class="pointer-events-auto mx-auto flex h-16 w-full max-w-[1360px] items-center gap-2 rounded-[22px] pl-3 pr-2 transition-[background-color,box-shadow] duration-300 md:gap-5 md:pl-5 md:pr-3"
      :class="scrolled ? 'bg-white/92 shadow-lg backdrop-blur-md' : 'bg-white/70 backdrop-blur-sm'">
      <div class="flex shrink-0 items-center gap-2 md:gap-3">
        <slot name="start" />
        <router-link :to="{ name: 'home' }" aria-label="學易點首頁" class="logo flex shrink-0 items-center gap-2 font-display text-[21px] text-ink">
          <img src="/image.png" alt="" class="h-9 w-auto" />
          <span class="hidden sm:inline">學易點<span class="text-brand">.</span></span>
        </router-link>
      </div>

      <slot name="links"><DotNav :links="links" class="max-lg:hidden" /></slot>

      <slot name="middle">
        <SearchBox :keyword="keyword" class="ml-auto w-full min-w-0 max-w-[380px]" @submit="handleSearch" />
      </slot>

      <nav aria-label="帳號" class="ml-auto flex shrink-0 items-center gap-1 md:gap-2">
        <!-- 有收藏才出現；手機放在選單裡 -->
        <Transition name="pop">
          <button v-if="profile.favorites.length" type="button" :aria-label="`收藏的課程，${profile.favorites.length} 門`" title="收藏的課程" class="icon-btn text-[21px] max-md:hidden!" @click="openCompare()"><AppIcon name="heart" /></button>
        </Transition>
        <router-link :to="{ name: 'checkout' }" :aria-label="`購物車，${cartCount} 門課程`" data-bag class="icon-btn relative text-[21px]">
          <AppIcon name="bag" />
          <Transition name="pop">
            <span v-if="cartCount" :key="cartCount"
              class="absolute right-0 top-0 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-coral px-1 font-display text-[12px] leading-none text-ink">{{ cartCount }}</span>
          </Transition>
        </router-link>
        <BaseButton v-if="!isLoggedIn" class="max-md:!hidden" size="sm" label="登入 / 註冊" @click="login" />
        <HeaderMenu @login="login" />
      </nav>
    </div>
  </header>
</template>

<style scoped>
.logo img { transition: rotate 0.5s var(--ease-spring); transform-origin: 40% 90%; }
.logo:hover img { rotate: -10deg; }
.pop-enter-active { animation: pop 0.42s var(--ease-spring); }
.pop-leave-active { position: absolute; opacity: 0; }
@keyframes pop { from { scale: 0.2; } }
</style>
