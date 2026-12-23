<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StudyHeatmap from '../../components/common/StudyHeatmap.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useLearningStore } from '../../stores/learning.js'
import { useNotesStore } from '../../stores/notes.js'
import { useProfileStore } from '../../stores/profile.js'
import { useRewardsStore } from '../../stores/rewards.js'
import { useScheduleStore } from '../../stores/schedule.js'
import { isQuizComplete, rankCareers } from '../../utils/careerQuiz.js'
import { formatDate } from '../../utils/format.js'
import { getAgenda } from '../../utils/agenda.js'
import { getLessons } from '../../data/curriculum.js'
import { getCourse } from '../../data/courses.js'

const router = useRouter()
const { userName } = useAuth()
const learning = useLearningStore()
const profile = useProfileStore()
const rewards = useRewardsStore()
const schedule = useScheduleStore()
const notes = useNotesStore()

const hour = new Date().getHours()
const greeting = hour < 5 ? '夜深了' : hour < 11 ? '早安' : hour < 18 ? '午安' : '晚安'

const current = computed(() => learning.recentCourse)
const nextLesson = computed(() => current.value && learning.nextLesson(current.value.id))
const weekHours = computed(() => learning.hoursThisWeek)
const goalPercent = computed(() => Math.min(100, Math.round((weekHours.value / profile.weeklyGoal) * 100)))

/* 今天的課；今天沒有就顯示下一個排定的時段 */
const agenda = computed(() => getAgenda(schedule.currentPlan, learning))

const direction = computed(() => (isQuizComplete(profile.quiz?.answers) ? rankCareers(profile.quiz.answers)[0] : null))
const usableCoupons = computed(() => rewards.coupons.filter((c) => c.status === 'usable'))
const nextBadge = computed(() =>
  rewards.badges.filter((b) => b.status === 'locked').sort((a, b) => b.progress - a.progress)[0])
const recentNotes = computed(() =>
  [...notes.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3)
    .map((n) => ({ ...n, course: getCourse(n.courseId)?.title, lesson: getLessons(n.courseId).find((l) => l.no === n.lessonNo)?.label })))

/* 新帳號的起步清單，三項都完成後自動消失 */
const steps = computed(() => [
  { done: Boolean(direction.value), title: '找到方向', desc: '8 題職涯測驗，約 2 分鐘', to: { name: 'home', query: { quiz: 1 } }, label: '開始測驗' },
  { done: learning.enrolledIds.length > 0, title: '選第一門課', desc: '每門課的第一章都能免費試看', to: { name: 'search' }, label: '探索課程' },
  { done: Boolean(schedule.plan), title: '排進行事曆', desc: '填好有空的時段，系統自動排課', to: { name: 'schedule' }, label: '安排時間' }
])
const showSteps = computed(() => steps.value.some((s) => !s.done))

const play = (courseId, lesson, t) => router.push({ name: 'coursePlayer', params: { id: courseId }, query: { lesson, ...(t != null && { t }) } })
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="page-title">{{ greeting }}，{{ userName }}</h1>
      <p class="page-desc">{{ learning.currentStreak ? `已經連續學習 ${learning.currentStreak} 天，今天也前進一點吧。` : '完成一個章節，開始累積你的連續學習天數。' }}</p>
    </header>

    <section v-if="showSteps" class="panel">
      <h2 class="panel-title">開始使用</h2>
      <ol class="mt-4 grid gap-3 md:grid-cols-3">
        <li v-for="(s, i) in steps" :key="s.title" class="flex flex-col gap-2 rounded-xl border border-[#E4E6EA] p-4"
          :class="{ 'bg-[#F3FAF6]': s.done }">
          <p class="flex items-center gap-2 text-[14px] font-bold text-[#111]">
            <span class="grid size-6 place-items-center rounded-full text-[11px] text-white"
              :class="s.done ? 'bg-[#1A5C3A]' : 'bg-[#1B3A5C]'">
              <i v-if="s.done" class="fa-solid fa-check"></i><template v-else>{{ i + 1 }}</template>
            </span>
            {{ s.title }}
          </p>
          <p class="text-[12px] text-[#666]">{{ s.desc }}</p>
          <router-link v-if="!s.done" :to="s.to" class="mt-auto text-[13px] font-semibold text-[#3672B5] hover:underline">{{ s.label }} →</router-link>
          <span v-else class="mt-auto text-[13px] font-medium text-[#1A5C3A]">已完成</span>
        </li>
      </ol>
    </section>

    <div class="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <!-- 繼續學習 -->
      <section class="relative overflow-hidden rounded-2xl bg-[#0D2238] p-6 text-white">
        <template v-if="current">
          <p class="text-[12px] font-semibold text-white/60">{{ current.completedChapters ? '繼續學習' : '開始學習' }}</p>
          <h2 class="mt-2 text-[20px] font-black leading-7">{{ current.title }}</h2>
          <p class="mt-1 text-[13px] text-white/70">下一章：{{ nextLesson.label }} {{ nextLesson.title }}（{{ nextLesson.duration }}）</p>
          <div class="mt-5 h-2 overflow-hidden rounded-full bg-white/15">
            <div class="h-full rounded-full bg-[#60A5FA] transition-all duration-700" :style="{ width: current.progress + '%' }"></div>
          </div>
          <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span class="text-[13px] text-white/70">{{ current.completedChapters }} / {{ current.totalChapters }} 章 · {{ current.progress }}%</span>
            <button class="rounded-xl bg-[#2563EB] px-5 py-2.5 text-[14px] font-bold transition-transform hover:-translate-y-0.5"
              @click="play(current.id, nextLesson.no)">
              <i class="fa-solid fa-play mr-1.5 text-[11px]"></i>上課
            </button>
          </div>
        </template>
        <div v-else class="py-4">
          <h2 class="text-[20px] font-black">{{ learning.enrolledIds.length ? '所有課程都完成了' : '還沒有課程' }}</h2>
          <p class="mt-2 text-[13px] text-white/70">挑一門課，從免費試看開始。</p>
          <router-link :to="{ name: 'search' }" class="mt-4 inline-block rounded-xl bg-[#2563EB] px-5 py-2.5 text-[14px] font-bold">探索課程</router-link>
        </div>
      </section>

      <!-- 本週目標 -->
      <section class="panel flex flex-col">
        <div class="flex items-center justify-between">
          <h2 class="panel-title">本週目標</h2>
          <router-link :to="{ name: 'settings' }" class="text-[12px] font-medium text-[#3672B5] hover:underline">調整</router-link>
        </div>
        <p class="mt-4 text-[32px] font-black leading-none text-[#111]">
          {{ weekHours.toFixed(1) }}<span class="ml-1 text-[14px] font-semibold text-[#666]">/ {{ profile.weeklyGoal }} 小時</span>
        </p>
        <div class="mt-4 h-2 overflow-hidden rounded-full bg-[#E5E7EB]">
          <div class="h-full rounded-full transition-all duration-700" :class="goalPercent >= 100 ? 'bg-[#1A5C3A]' : 'bg-[#3672B5]'" :style="{ width: goalPercent + '%' }"></div>
        </div>
        <p class="mt-3 text-[12px] text-[#666]">{{ goalPercent >= 100 ? '本週目標達成！' : `還差 ${(profile.weeklyGoal - weekHours).toFixed(1)} 小時` }} · 以完成章節的長度計算</p>
      </section>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- 今日課表 -->
      <section class="panel">
        <div class="flex items-center justify-between">
          <h2 class="panel-title">{{ agenda.isToday ? '今天的課' : '接下來的課' }}</h2>
          <router-link :to="{ name: 'schedule' }" class="text-[12px] font-medium text-[#3672B5] hover:underline">完整課表</router-link>
        </div>
        <ul v-if="agenda.items.length" class="mt-4 flex flex-col gap-2">
          <li v-for="item in agenda.items" :key="item.key">
            <button class="flex w-full items-center gap-3 rounded-xl border border-[#E4E6EA] px-4 py-3 text-left transition-colors hover:bg-[#F8F9FA]"
              @click="play(item.courseId, item.lessonNo)">
              <span class="h-9 w-1 rounded-full" :style="{ backgroundColor: item.color }"></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[14px] font-bold text-[#111]">{{ item.title }}</span>
                <span class="block truncate text-[12px] text-[#666]">{{ item.chapter }}</span>
              </span>
              <span class="shrink-0 text-right text-[12px] text-[#666]">{{ agenda.isToday ? '' : item.dateLabel }}<br v-if="!agenda.isToday">{{ item.timeRange }}</span>
              <i v-if="item.done" class="fa-solid fa-circle-check text-[#1A5C3A]" aria-label="已完成"></i>
            </button>
          </li>
        </ul>
        <p v-else class="py-8 text-center text-[13px] text-[#666]">{{ schedule.plan ? '課表上的章節都完成了' : '還沒有安排課表' }}</p>
      </section>

      <!-- 獎勵與方向 -->
      <section class="panel flex flex-col gap-4">
        <h2 class="panel-title">進度與獎勵</h2>
        <router-link v-if="nextBadge" :to="{ name: 'achievements' }" class="block rounded-xl bg-[#F8F9FA] px-4 py-3">
          <span class="flex justify-between text-[13px]"><b class="text-[#111]">{{ nextBadge.symbol }} {{ nextBadge.name }}</b><span class="text-[#666]">{{ nextBadge.progress }}%</span></span>
          <span class="mt-1 block text-[12px] text-[#666]">{{ nextBadge.remainText }}</span>
        </router-link>
        <router-link :to="{ name: 'achievements' }" class="flex items-center justify-between rounded-xl bg-[#FFFBEC] px-4 py-3 text-[13px] text-[#7A5500]">
          <span><i class="fa-solid fa-ticket mr-2"></i>可用折價券 <b>{{ usableCoupons.length }}</b> 張</span>
          <span v-if="usableCoupons.length" class="text-[12px]">最近 {{ formatDate(usableCoupons.map((c) => c.expiresAt).sort((a, b) => a - b)[0]) }} 到期</span>
        </router-link>
        <router-link :to="{ name: 'home', query: { quiz: 1 } }" class="flex items-center justify-between rounded-xl bg-[#EEF2F7] px-4 py-3 text-[13px] text-[#1B3A5C]">
          <span><i class="fa-solid fa-compass mr-2"></i>{{ direction ? `測驗推薦方向：${direction.title}` : '還沒做職涯方向測驗' }}</span>
          <span class="text-[12px] font-semibold">{{ direction ? '看結果' : '去測驗' }} →</span>
        </router-link>
      </section>
    </div>

    <section class="panel">
      <h2 class="panel-title">學習紀錄</h2>
      <p class="mt-1 text-[12px] text-[#666]">最近 18 週每天完成的章節數 · 本月共 {{ learning.completedThisMonth }} 章 · 最長連續 {{ learning.longestStreak }} 天</p>
      <StudyHeatmap class="mt-4" :counts="learning.dailyCounts" />
    </section>

    <section v-if="recentNotes.length" class="panel">
      <div class="flex items-center justify-between">
        <h2 class="panel-title">最近的筆記</h2>
        <router-link :to="{ name: 'allNotes' }" class="text-[12px] font-medium text-[#3672B5] hover:underline">全部筆記</router-link>
      </div>
      <ul class="mt-4 grid gap-3 md:grid-cols-3">
        <li v-for="n in recentNotes" :key="n.id">
          <button class="h-full w-full rounded-xl bg-[#F8F9FA] p-4 text-left transition-colors hover:bg-[#EEF2F7]" @click="play(n.courseId, n.lessonNo, n.seconds)">
            <span class="line-clamp-2 text-[13px] leading-5 text-[#222]">{{ n.text }}</span>
            <span class="mt-2 block truncate text-[11px] text-[#666]">{{ n.lesson }} · {{ n.course }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
