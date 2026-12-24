<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UserAvatar from './UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { dashboardNav } from '../../data/dashboardNav.js'
import { useLearningStore } from '../../stores/learning.js'

const route = useRoute()
const router = useRouter()
const { userName, logout } = useAuth()
const { toast } = useToast()
const learning = useLearningStore()

const leaving = ref(false)
function handleLogout() {
  leaving.value = true
  setTimeout(() => router.push({ name: 'home' }).then(() => { logout(); toast('已登出') }), 600)
}

/* 窄螢幕是橫向捲動的選單，讓目前這一項保持在看得到的位置 */
const nav = ref(null)
watch(() => route.name, async () => {
  await nextTick()
  nav.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
}, { immediate: true })
</script>

<template>
  <!-- 桌面為左側欄；較窄的螢幕改成標題列下方的橫向選單 -->
  <aside class="fixed inset-x-0 top-20 z-20 border-b border-[#E5E7EB] bg-white lg:right-auto lg:flex lg:h-[calc(100vh-80px)] lg:w-[260px] lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
    <div class="hidden px-7 pb-4 pt-7 lg:block">
      <div class="flex items-center gap-4">
        <UserAvatar :size="44" />
        <div class="min-w-0">
          <p class="text-[13px] text-[#6E6E6E]">Hi,</p>
          <p class="truncate text-[16px] font-bold tracking-[-0.32px] text-[#111]">{{ userName }}</p>
        </div>
      </div>
      <p v-if="learning.currentStreak" class="mt-4 inline-flex rounded-md border border-[#F5D87A] bg-[#FFF9EC] px-[11px] py-[5px] text-[11px] font-semibold text-[#92600A]">連續學習 {{ learning.currentStreak }} 天</p>
    </div>

    <nav ref="nav" aria-label="學習中心" class="flex gap-[2px] overflow-x-auto px-2 py-1.5 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:px-4 lg:pb-0 lg:pt-1">
      <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }" :aria-current="route.name === item.route ? 'page' : undefined"
        class="flex shrink-0 items-center gap-2 rounded-[10px] px-3 py-2.5 text-[13px] tracking-[-0.14px] transition-colors duration-150 lg:px-[14px] lg:py-[11px] lg:text-[14px]"
        :class="route.name === item.route ? 'bg-[#EEF2F7] font-semibold text-[#2D5F97]' : 'text-[#555] hover:bg-[#F8F9FA] hover:text-[#333]'">
        <i :class="item.icon" class="w-4 text-center text-[14px]"></i>
        {{ item.label }}
        <span v-if="route.name === item.route" class="ml-auto hidden size-[5px] rounded-full bg-[#3672B5] lg:block"></span>
      </router-link>
    </nav>

    <div class="mt-auto hidden px-4 pb-6 pt-6 lg:block">
      <button :disabled="leaving" @click="handleLogout"
        class="flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#E5E7EB] px-[14px] py-[11px] text-[14px] font-medium text-[#666] transition-colors duration-150 hover:border-red-300 hover:bg-red-50 hover:text-[#C0392B] disabled:pointer-events-none disabled:opacity-60">
        <i class="fa-solid text-[14px]" :class="leaving ? 'fa-spinner fa-spin text-[#C0392B]' : 'fa-right-from-bracket'"></i>
        {{ leaving ? '登出中...' : '登出' }}
      </button>
    </div>
  </aside>
</template>
