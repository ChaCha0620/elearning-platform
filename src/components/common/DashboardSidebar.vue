<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import UserAvatar from './UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { dashboardNav } from '../../data/dashboardNav.js'
import { useLearningStore } from '../../stores/learning.js'

const route = useRoute()
const { userName } = useAuth()
const learning = useLearningStore()

/* 窄螢幕的選單比畫面寬，換頁後把目前這一項捲到中間 */
const nav = ref(null)
watch(() => route.name, () => nextTick(() => {
  const el = nav.value?.querySelector('[aria-current]')
  if (el) nav.value.scrollTo({ left: el.offsetLeft - (nav.value.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' })
}), { immediate: true })
</script>

<template>
  <!-- 桌面為左側欄；較窄的螢幕改成標題列下方的橫向選單 -->
  <aside
    class="fixed inset-x-0 top-20 z-20 border-b border-[#E5E7EB] bg-white lg:right-auto lg:flex lg:h-[calc(100vh-80px)] lg:w-[260px] lg:flex-col lg:border-b-0 lg:border-r">
    <div class="hidden px-7 pb-4 pt-7 lg:block">
      <div class="flex items-center gap-4">
        <UserAvatar :size="44" />
        <div class="min-w-0">
          <p class="text-[13px] text-[#5F6673]">Hi,</p>
          <p class="truncate text-[16px] font-bold tracking-[-0.32px] text-[#111]">{{ userName }}</p>
        </div>
      </div>
      <p v-if="learning.currentStreak"
        class="mt-4 inline-flex rounded-md border border-[#F5D87A] bg-[#FFF9EC] px-[11px] py-[5px] text-[11px] font-semibold text-[#92600A]">
        連續學習 {{ learning.currentStreak }} 天
      </p>
    </div>

    <nav ref="nav" aria-label="學習中心" class="relative flex gap-[2px] overflow-x-auto px-2 py-1.5 lg:flex-col lg:px-4 lg:pb-0 lg:pt-1">
      <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }"
        :aria-current="route.name === item.route ? 'page' : undefined"
        class="flex shrink-0 items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] tracking-[-0.14px] transition-colors duration-150 lg:px-[14px] lg:py-[11px] lg:text-[14px]"
        :class="route.name === item.route ? 'bg-[#EEF2F7] font-semibold text-[#2D5F97]' : 'text-[#555] hover:bg-[#F8F9FA] hover:text-[#333]'">
        <i :class="item.icon" class="w-4 text-center text-[14px]"></i>
        {{ item.label }}
      </router-link>
    </nav>
  </aside>
</template>
