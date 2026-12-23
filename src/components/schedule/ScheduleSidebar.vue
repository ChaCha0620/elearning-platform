<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../../composables/useAuth'
import { useLearningStore } from '../../stores/learning.js'

const router = useRouter()
const { logout } = useAuth()
const learning = useLearningStore()

const isLoggingOut = ref(false)

async function handleLogout() {
  isLoggingOut.value = true
  await new Promise(resolve => setTimeout(resolve, 1200))
  logout()
  router.push('/')
}

defineProps({
  userName: { type: String, default: '' },
  activeItem: { type: String, default: '我的課表' }
})

const navItems = [
  {
    label: '我的課表',
    icon: 'calendar',
    route: { name: 'schedule' }
  },
  {
    label: '已購課程',
    icon: 'book',
    route: { name: 'myCourses' }
  },
  {
    label: '能力指標',
    icon: 'chart',
    route: { name: 'skillMetrics' }
  },
  {
    label: '成就背包',
    icon: 'trophy',
    route: { name: 'achievements' }
  },
  {
    label: '帳號設定',
    icon: 'settings',
    route: null
  }
]
</script>

<template>
  <!-- 桌面為左側欄；較窄的螢幕改成標題列下方的橫向選單 -->
  <aside
    class="fixed inset-x-0 top-20 z-30 border-b border-[#E5E7EB] bg-white lg:right-auto lg:flex lg:h-[calc(100vh-80px)] lg:w-[260px] lg:flex-col lg:border-b-0 lg:border-r">
    <!-- User profile -->
    <div class="hidden px-7 pb-4 pt-7 lg:block">
      <div class="flex items-center gap-4">
        <!-- Avatar -->
        <div
          class="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[#E5E7EB] bg-[#EEF2F7]">
          <i class="fa-solid fa-circle-user text-[28px] text-[#BBB]"></i>
        </div>
        <div class="flex flex-col gap-[2px]">
          <span class="text-[13px] text-[#888]">Hi,</span>
          <span class="text-[16px] font-bold tracking-[-0.32px] text-[#111]">{{ userName }}</span>
        </div>
      </div>
      <!-- Streak badge -->
      <div v-if="learning.currentStreak > 0"
        class="mt-4 inline-flex rounded-md border border-[#F5D87A] bg-[#FFF9EC] px-[11px] py-[5px]">
        <span class="text-[11px] font-semibold text-[#92600A]">連續學習 {{ learning.currentStreak }} 天</span>
      </div>
    </div>

    <!-- Navigation -->
    <nav aria-label="學習中心" class="flex gap-[2px] overflow-x-auto px-2 py-1.5 lg:flex-col lg:px-4 lg:pb-0 lg:pt-1">
      <component v-for="item in navItems" :key="item.label" :is="item.route ? 'router-link' : 'button'"
        v-bind="item.route ? { to: item.route } : {}"
        class="flex shrink-0 items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] lg:px-[14px] lg:py-[11px] lg:text-[14px] tracking-[-0.14px] transition-colors duration-150"
        :class="[
          activeItem === item.label
            ? 'bg-[#EEF2F7] font-semibold text-[#3672B5]'
            : item.route
              ? 'font-normal text-[#555] hover:bg-[#F8F9FA] hover:text-[#333]'
              : 'font-normal text-[#555] hover:bg-[#F8F9FA] hover:text-[#333]'
        ]">
        <i v-if="item.icon === 'calendar'" class="fa-regular fa-calendar-days text-[14px]"></i>
        <i v-else-if="item.icon === 'book'" class="fa-solid fa-book-open text-[14px]"></i>
        <i v-else-if="item.icon === 'chart'" class="fa-solid fa-chart-line text-[14px]"></i>
        <i v-else-if="item.icon === 'trophy'" class="fa-solid fa-trophy text-[14px]"></i>
        <i v-else class="fa-solid fa-gear text-[14px]"></i>

        {{ item.label }}

        <!-- Active dot -->
        <span v-if="activeItem === item.label" class="ml-auto hidden size-[5px] lg:block rounded-full bg-[#3672B5]" />
      </component>
    </nav>

    <!-- Spacer -->
    <div class="hidden flex-1 lg:block" />

    <!-- Logout button -->
    <div class="hidden px-4 pb-6 lg:block">
      <button @click="handleLogout" :disabled="isLoggingOut"
        class="flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#E5E7EB] px-[14px] py-[11px] text-[14px] font-medium text-[#888] transition-colors duration-150 hover:border-red-300 hover:bg-red-50 hover:text-red-500 disabled:pointer-events-none disabled:opacity-60">
        <i v-if="isLoggingOut" class="fa-solid fa-spinner fa-spin text-[14px] text-red-400"></i>
        <i v-else class="fa-solid fa-right-from-bracket text-[14px]"></i>
        {{ isLoggingOut ? '登出中...' : '登出' }}
      </button>
    </div>
  </aside>
</template>
