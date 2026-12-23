<script setup>
import CourseCover from '../../components/common/CourseCover.vue'
import { popularBeginnerCourses } from '../../utils/popular.js'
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
import { getAgenda, getMissed } from '../../utils/agenda.js'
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
const missedCount = computed(() => getMissed(schedule.currentPlan, learning).length)

const direction = computed(() => (isQuizComplete(profile.quiz?.answers) ? rankCareers(profile.quiz.answers)[0] : null))
const usableCoupons = computed(() => rewards.coupons.filter((c) => c.status === 'usable'))
const nextBadge = computed(() =>
  rewards.badges.filter((b) => b.status === 'locked').sort((a, b) => b.progress - a.progress)[0])
const recentNotes = computed(() =>
  [...notes.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3)
    .map((n) => ({ ...n, course: getCourse(n.courseId)?.title, lesson: getLessons(n.courseId).find((l) => l.no === n.lessonNo)?.label })))

const todo = computed(() => [
  { done: Boolean(direction.value), title: '做方向測驗', desc: '8 題，約 2 分鐘', icon: 'fa-solid fa-compass', to: { name: 'home', query: { quiz: 1 } } },
  { done: false, title: '選第一門課', desc: '第一章都能免費試看', icon: 'fa-solid fa-book-open', to: { name: 'search' } },
  { done: Boolean(schedule.plan), title: '安排課表', desc: '自動排進有空的時段', icon: 'fa-regular fa-calendar-days', to: { name: 'schedule' } }
].filter((s) => !s.done))

const play = (courseId, lesson, t) => router.push({ name: 'coursePlayer', params: { id: courseId }, query: { lesson, ...(t != null && { t }) } })
const popularStarters = popularBeginnerCourses.slice(0, 3)
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="page-title">{{ greeting }}，{{ userName }}</h1>
      <p class="page-desc">{{ learning.currentStreak ? `已經連續學習 ${learning.currentStreak} 天，今天也前進一點吧。` : '完成一個章節，開始累積你的連續學習天數。' }}</p>
    </header>

    <!-- 全新帳號：先給三個起點，等有課程再顯示進度與紀錄 -->
    <template v-if="!learning.enrolledIds.length">
      <ol class="grid gap-4 md:grid-cols-3">
        <li v-for="(s, i) in todo" :key="s.title">
          <router-link :to="s.to" class="panel group flex h-full flex-col transition-colors hover:border-[#3672B5] md:!p-7">
            <i :class="s.icon" class="text-[24px] text-[#3672B5]"></i>
            <b class="mt-4 text-[18px] text-[#111]">{{ i + 1 }}. {{ s.title }}</b>
            <span class="mt-1 text-[14px] text-[#555]">{{ s.desc }}</span>
          </router-link>
        </li>
      </ol>
      <section>
        <h2 class="text-[20px] font-black tracking-[-0.02em] text-[#111]">最多人從這幾門開始</h2>
        <ul class="mt-4 grid gap-4 md:grid-cols-3">
          <li v-for="c in popularStarters" :key="c.id">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="block h-full overflow-hidden rounded-[16px] border border-[#D9DDE4] bg-white transition-colors hover:border-[#3672B5]">
              <CourseCover :course-id="c.id" class="h-[110px]" />
              <span class="block p-4"><b class="block text-[15px] leading-6 text-[#111]">{{ c.title }}</b><span class="text-[13px] text-[#5F6673]">{{ c.hours }} 小時・{{ c.price }}・第一章免費</span></span>
            </router-link>
          </li>
        </ul>
      </section>
    </template>

    <template v-else>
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
            <button class="btn !px-6 !py-3 !text-[14px]"
              @click="play(current.id, nextLesson.no)">
              <i class="fa-solid fa-play text-[11px]"></i>{{ current.completedChapters ? '繼續上課' : '開始上課' }}
            </button>
          </div>
        </template>
        <div v-else class="py-4">
          <h2 class="text-[20px] font-black">所有課程都完成了</h2>
          <p class="mt-2 text-[13px] text-white/70">挑下一門課，第一章都能免費試看。</p>
          <router-link :to="{ name: 'search' }" class="mt-4 inline-block rounded-xl bg-[#3672B5] px-5 py-2.5 text-[14px] font-bold">探索課程</router-link>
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
        <router-link v-if="missedCount" :to="{ name: 'schedule' }" class="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#FFF9E8] px-4 py-3 text-[13px] text-[#6B4A00]">
          <span>有 {{ missedCount }} 個時段過了還沒上，可以從今天重新排。</span><b class="shrink-0">重新排課 →</b>
        </router-link>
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
        <div v-else class="py-8 text-center text-[14px] text-[#555]">
          {{ schedule.plan ? '課表上的章節都完成了。' : '還沒有安排課表。' }}
          <router-link v-if="!schedule.plan" :to="{ name: 'schedule' }" class="btn btn-ghost mx-auto mt-4 !flex w-fit">選有空的時段</router-link>
        </div>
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
          <span><i class="fa-solid fa-compass mr-2"></i>{{ direction ? `最適合的方向：${direction.title}` : '還沒做方向測驗' }}</span>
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
    </template>
  </div>
</template>
