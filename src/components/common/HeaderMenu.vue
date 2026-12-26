<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BaseButton from './BaseButton.vue'
import UserAvatar from './UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useCompare } from '../../composables/useCompare.js'
import { useLogout } from '../../composables/useLogout.js'
import { dashboardNav } from '../../data/dashboardNav.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'

/* 登入後是頭像選單；手機沒有位置放連結，未登入也用同一個選單收起來 */
const emit = defineEmits(['login'])
const route = useRoute()
const { isLoggedIn, userName } = useAuth()
const { leaving, logout } = useLogout()
const { openCompare } = useCompare()
const learning = useLearningStore()
const profile = useProfileStore()
const open = ref(false)
watch(() => route.fullPath, () => { open.value = false })

const siteLinks = [
  { label: '探索課程', icon: 'compass', to: { name: 'search' } },
  { label: '講師', icon: 'chalkboard-teacher', to: { name: 'instructors' } },
  { label: '斜槓潛力測驗', icon: 'dna', to: { name: 'home', query: { quiz: 1 } } }
]
const itemClass = 'flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-body transition-colors hover:bg-page hover:text-ink'

function login() {
  open.value = false
  emit('login')
}

async function handleLogout() {
  await logout()
  open.value = false
}

function onFocusOut(e) {
  if (!e.currentTarget.contains(e.relatedTarget)) open.value = false
}
</script>

<template>
  <div class="relative" :class="!isLoggedIn && 'lg:hidden'" @focusout="onFocusOut" @keydown.esc="open = false">
    <button :aria-expanded="open" :aria-label="isLoggedIn ? `${userName} 的選單` : '選單'"
      class="flex min-h-11 items-center gap-2 rounded-full p-1 transition-colors duration-200 hover:bg-sunken" :class="isLoggedIn && 'md:pr-3'" @click="open = !open">
      <template v-if="isLoggedIn">
        <UserAvatar :size="36" />
        <span class="hidden max-w-[100px] truncate font-display text-[15px] text-ink md:inline">{{ userName }}</span>
        <AppIcon name="caret-down" class="hidden text-[12px] text-mute transition-transform duration-200 md:block" :class="open && 'rotate-180'" />
      </template>
      <span v-else class="grid size-9 place-items-center text-[22px] text-ink"><AppIcon :name="open ? 'x' : 'list'" /></span>
    </button>

    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="scale-95 opacity-0 -translate-y-1"
      leave-active-class="transition duration-100 ease-in" leave-to-class="scale-95 opacity-0">
      <div v-if="open" class="absolute right-0 top-full mt-3 w-[256px] origin-top-right overflow-hidden rounded-2xl bg-white p-2 shadow-xl ring-1 ring-line">
        <div v-if="isLoggedIn" class="mb-2 rounded-xl bg-brand-soft p-4">
          <div class="flex items-center gap-3">
            <UserAvatar :size="44" />
            <div class="min-w-0">
              <p class="text-[13px] text-body">Hi,</p>
              <p class="truncate font-display text-[18px] text-ink">{{ userName }}</p>
            </div>
          </div>
          <p v-if="learning.currentStreak" class="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-warn"><AppIcon name="fire-fill" class="text-[17px] text-coral" />連續學習 {{ learning.currentStreak }} 天</p>
        </div>

        <div class="lg:hidden" :class="isLoggedIn && 'mb-2 border-b border-line pb-2'">
          <router-link v-for="item in siteLinks" :key="item.label" :to="item.to" :class="itemClass" @click="open = false">
            <AppIcon :name="item.icon" class="text-[18px]" />{{ item.label }}
          </router-link>
          <button v-if="profile.favorites.length" type="button" class="w-full md:hidden!" :class="itemClass" @click="open = false; openCompare()"><AppIcon name="heart" class="text-[18px]" />收藏的課程（{{ profile.favorites.length }}）</button>
        </div>

        <template v-if="isLoggedIn">
          <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }" :class="itemClass" @click="open = false">
            <AppIcon :name="item.icon" class="text-[18px]" />{{ item.label }}
          </router-link>
          <button class="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl border-t border-line px-3 text-[15px] text-bad transition-colors hover:bg-bad-soft disabled:pointer-events-none" :disabled="leaving" @click="handleLogout">
            <AppIcon :name="leaving ? 'circle-notch' : 'sign-out'" class="text-[18px]" :class="leaving && 'animate-spin'" />{{ leaving ? '登出中...' : '登出' }}
          </button>
        </template>
        <BaseButton v-else class="mt-2 md:hidden!" label="登入 / 註冊" full @click="login" />
      </div>
    </Transition>
  </div>
</template>
