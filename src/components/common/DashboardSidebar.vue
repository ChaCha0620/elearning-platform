<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UserAvatar from './UserAvatar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useToast } from '../../composables/useToast.js'
import { dashboardNav } from '../../data/dashboardNav.js'
import { useLearningStore } from '../../stores/learning.js'
import { WEEKDAYS } from '../../utils/coursePlan.js'
import { addDays, mondayOf, studyDay, toDateKey } from '../../utils/week.js'

const route = useRoute()
const router = useRouter()
const { userName, logout } = useAuth()
const { toast } = useToast()
const learning = useLearningStore()

const today = studyDay(new Date())
const week = computed(() => WEEKDAYS.map((name, i) => {
  const key = toDateKey(addDays(mondayOf(today), i))
  return { name, done: Boolean(learning.dailyCounts[key]), today: key === toDateKey(today) }
}))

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
  <!-- 桌面是側欄；較窄的螢幕改成內容上方的橫向選單 -->
  <div class="max-lg:mb-5 lg:p-3">
    <div class="rounded-[18px] bg-brand-soft p-4 max-lg:hidden">
      <div class="flex items-center gap-3">
        <UserAvatar :size="46" />
        <div class="min-w-0">
          <p class="text-[13px] text-body">Hi,</p>
          <p class="truncate font-display text-[19px] leading-[1.3] text-ink">{{ userName }}</p>
        </div>
      </div>
      <!-- 這週學了哪幾天：一天一個點，連續的會連起來 -->
      <ol class="mt-4 grid grid-cols-7" :aria-label="`這週有 ${week.filter((d) => d.done).length} 天上了課`">
        <li v-for="(d, i) in week" :key="d.name" class="relative grid justify-items-center gap-1 text-[12px]" :class="d.today ? 'font-semibold text-ink' : 'text-mute'">
          <span v-if="i && d.done && week[i - 1].done" class="absolute right-1/2 top-[7px] h-1.5 w-full bg-brand"></span>
          <span class="relative z-[1] grid size-5 place-items-center rounded-full text-[11px] text-white" :class="d.done ? 'bg-brand' : d.today ? 'bg-white ring-2 ring-inset ring-brand' : 'bg-white'"><AppIcon v-if="d.done" name="check" /></span>{{ d.name }}
        </li>
      </ol>
      <p v-if="learning.currentStreak" class="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-ink"><AppIcon name="fire-fill" class="text-[18px] text-coral" />連續學習 {{ learning.currentStreak }} 天</p>
    </div>

    <nav ref="nav" aria-label="學習中心" class="flex gap-2 overflow-x-auto [scrollbar-width:none] max-lg:-mx-4 max-lg:px-4 max-lg:pb-2 md:max-lg:-mx-6 md:max-lg:px-6 lg:mt-3 lg:flex-col lg:gap-1">
      <router-link v-for="item in dashboardNav" :key="item.route" :to="{ name: item.route }" :aria-current="route.name === item.route ? 'page' : undefined"
        class="flex min-h-11 shrink-0 items-center gap-3 rounded-full px-4 font-display text-[15px] transition-colors duration-150 max-lg:gap-2 max-lg:shadow-sm lg:min-h-12 lg:rounded-[16px]"
        :class="route.name === item.route ? 'bg-ink text-white lg:bg-page lg:text-ink' : 'bg-white text-body hover:text-ink lg:hover:bg-page'">
        <AppIcon :name="item.icon" class="text-[22px] max-lg:text-[18px]" :class="route.name === item.route && 'lg:text-brand'" />{{ item.label }}
        <span v-if="route.name === item.route" class="ml-auto size-2 rounded-full bg-brand max-lg:hidden"></span>
      </router-link>
    </nav>

    <button type="button" :disabled="leaving" class="mt-3 flex min-h-12 w-full items-center gap-3 border-t-2 border-dotted border-line px-4 pt-3 text-[15px] text-body transition-colors hover:text-bad disabled:pointer-events-none max-lg:hidden" @click="handleLogout">
      <AppIcon :name="leaving ? 'circle-notch' : 'sign-out'" class="text-[20px]" :class="leaving && 'animate-spin text-bad'" />{{ leaving ? '登出中...' : '登出' }}
    </button>
  </div>
</template>
