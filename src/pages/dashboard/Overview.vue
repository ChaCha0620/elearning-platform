<script setup>
import CourseCover from '../../components/common/CourseCover.vue'
import StationCode from '../../components/common/StationCode.vue'
import { popularBeginnerCourses } from '../../utils/popular.js'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StudyHeatmap from '../../components/common/StudyHeatmap.vue'
import PhraseText from '../../components/common/PhraseText.js'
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
  { done: Boolean(direction.value), title: '做方向測驗', desc: '8 題，約 2 分鐘', to: { name: 'home', query: { quiz: 1 } } },
  { done: false, title: '選第一門課', desc: '第一章都能免費試看', to: { name: 'search' } },
  { done: Boolean(schedule.plan), title: '安排課表', desc: '自動排進有空的時段', to: { name: 'schedule' } }
].filter((s) => !s.done))

const play = (courseId, lesson, t) => router.push({ name: 'coursePlayer', params: { id: courseId }, query: { lesson, ...(t != null && { t }) } })
const popularStarters = popularBeginnerCourses.slice(0, 3)
</script>

<template>
  <div class="space-y-10">
    <header>
      <h1 class="page-title">{{ greeting }}，{{ userName }}</h1>
      <p class="page-desc">{{ learning.currentStreak ? `已經連續學習 ${learning.currentStreak} 天，今天也前進一點吧。` : '完成一個章節，開始累積你的連續學習天數。' }}</p>
    </header>

    <!-- 全新帳號：先給三個起點，等有課程再顯示進度與紀錄 -->
    <template v-if="!learning.enrolledIds.length">
      <ol class="divide-y divide-line border-y border-line">
        <li v-for="(s, i) in todo" :key="s.title">
          <router-link :to="s.to" class="group flex items-center gap-5 py-5">
            <span class="grid size-10 shrink-0 place-items-center rounded-full border-4 border-ink font-title text-lead font-bold" :class="!i && 'bg-sun'">{{ i + 1 }}</span>
            <span class="flex-1"><b class="font-title text-h3 group-hover:underline">{{ s.title }}</b><span class="block text-ink-2">{{ s.desc }}</span></span>
            <i class="fa-solid fa-arrow-right transition-transform duration-150 group-hover:translate-x-1"></i>
          </router-link>
        </li>
      </ol>
      <section>
        <h2 class="section-title">最多人從這幾門開始</h2>
        <ul class="mt-5 grid gap-x-7 gap-y-8 sm:grid-cols-3">
          <li v-for="c in popularStarters" :key="c.id">
            <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="group block">
              <CourseCover :course-id="c.id" class="aspect-[2/1] rounded-xl" />
              <b class="mt-3 block font-title text-lead leading-[1.5] group-hover:underline">{{ c.title }}</b><span class="text-note text-ink-3">{{ c.hours }} 小時・{{ c.price }}・第一章免費</span>
            </router-link>
          </li>
        </ul>
      </section>
    </template>

    <template v-else>
      <!-- 黃色＝你在這裡：整頁只有一個最重要的動作 -->
      <section class="rounded-xl bg-sun p-6 md:p-8">
        <template v-if="current">
          <p class="flex flex-wrap items-center gap-x-3 gap-y-1"><StationCode :course-id="current.id" /><span>{{ current.title }}</span></p>
          <h2 class="mt-2 text-h2 md:text-h1">{{ nextLesson.label }} <PhraseText :text="nextLesson.title" /></h2>
          <div class="mt-5 h-2 max-w-[520px] overflow-hidden rounded bg-ink/15"><div class="h-full rounded bg-ink" :style="{ width: current.progress + '%' }"></div></div>
          <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" class="btn btn-lg" @click="play(current.id, nextLesson.no)"><i class="fa-solid fa-play text-ui"></i>{{ current.completedChapters ? '繼續上課' : '開始上課' }}</button>
            <span>{{ current.completedChapters }} / {{ current.totalChapters }} 章，這一章 {{ nextLesson.duration }}</span>
          </div>
        </template>
        <template v-else>
          <h2 class="text-h2">所有課程都完成了</h2>
          <p class="mt-1">挑下一門課，第一章都能免費試看。</p>
          <router-link :to="{ name: 'search' }" class="btn btn-lg mt-5">探索課程</router-link>
        </template>
      </section>

      <div class="grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section>
          <div class="flex items-baseline justify-between gap-4">
            <h2 class="section-title">{{ agenda.isToday ? '今天的課' : '接下來的課' }}</h2>
            <router-link :to="{ name: 'schedule' }" class="link">完整課表</router-link>
          </div>
          <p v-if="missedCount" class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-sun-soft px-4 py-3">
            <span>有 {{ missedCount }} 個時段過了還沒上，可以從今天重新排。</span><router-link :to="{ name: 'schedule' }" class="link">重新排課</router-link>
          </p>
          <ul v-if="agenda.items.length" class="mt-2 divide-y divide-line">
            <li v-for="item in agenda.items" :key="item.key">
              <button type="button" class="group flex w-full items-start gap-4 py-3.5 text-left" @click="play(item.courseId, item.lessonNo)">
                <span class="w-[104px] shrink-0 tabular-nums text-ink-2"><template v-if="!agenda.isToday">{{ item.dateLabel }}<br></template>{{ item.timeRange }}</span>
                <span class="min-w-0 flex-1"><b class="group-hover:underline">{{ item.chapter }}</b><span class="mt-1 flex items-center gap-2 text-note text-ink-3"><StationCode :course-id="item.courseId" /><span class="truncate">{{ item.title }}</span></span></span>
                <i v-if="item.done" class="fa-solid fa-check mt-1 text-ok" role="img" aria-label="已完成"></i>
              </button>
            </li>
          </ul>
          <div v-else class="mt-3 text-ink-2">
            {{ schedule.plan ? '課表上的章節都完成了。' : '還沒有安排課表。' }}
            <router-link v-if="!schedule.plan" :to="{ name: 'schedule' }" class="link text-ink">選有空的時段</router-link>
          </div>
        </section>

        <section>
          <div class="flex items-baseline justify-between gap-4">
            <h2 class="section-title">本週目標</h2>
            <router-link :to="{ name: 'settings' }" class="link">調整</router-link>
          </div>
          <p class="mt-3 display tabular-nums">{{ weekHours.toFixed(1) }}<span class="ml-2 font-sans text-ui font-normal text-ink-2">/ {{ profile.weeklyGoal }} 小時</span></p>
          <div class="bar mt-4"><span :style="{ width: goalPercent + '%' }"></span></div>
          <p class="mt-2 text-note text-ink-3">{{ goalPercent >= 100 ? '本週目標達成！' : `還差 ${(profile.weeklyGoal - weekHours).toFixed(1)} 小時` }}，以完成章節的長度計算</p>
        </section>

        <section>
          <h2 class="section-title">學習紀錄</h2>
          <p class="text-ink-2">本月上了 {{ learning.completedThisMonth }} 章，最長連續 {{ learning.longestStreak }} 天。</p>
          <StudyHeatmap class="mt-4" :counts="learning.dailyCounts" />
        </section>

        <section>
          <h2 class="section-title">獎勵與方向</h2>
          <ul class="mt-1 divide-y divide-line">
            <li v-if="nextBadge"><router-link :to="{ name: 'achievements' }" class="group block py-3"><span class="flex justify-between gap-3"><b class="group-hover:underline">{{ nextBadge.name }}</b><span class="tabular-nums">{{ nextBadge.progress }}%</span></span><span class="block text-note text-ink-3">{{ nextBadge.remainText }}</span></router-link></li>
            <li><router-link :to="{ name: 'achievements' }" class="group block py-3"><b class="group-hover:underline">{{ usableCoupons.length }} 張折價券可用</b>
              <span v-if="usableCoupons.length" class="block text-note text-ink-3">最近 {{ formatDate(usableCoupons.map((c) => c.expiresAt).sort((a, b) => a - b)[0]) }} 到期</span></router-link></li>
            <li><router-link :to="{ name: 'home', query: { quiz: 1 } }" class="group block py-3"><b class="group-hover:underline">{{ direction ? direction.title : '做方向測驗' }}</b><span class="block text-note text-ink-3">{{ direction ? '最適合你的方向，看完整結果' : '8 題，約 2 分鐘' }}</span></router-link></li>
          </ul>
        </section>
      </div>

      <section v-if="recentNotes.length">
        <div class="flex items-baseline justify-between gap-4">
          <h2 class="section-title">最近的筆記</h2>
          <router-link :to="{ name: 'allNotes' }" class="link">全部筆記</router-link>
        </div>
        <ul class="mt-3 grid gap-4 md:grid-cols-3">
          <li v-for="n in recentNotes" :key="n.id">
            <button type="button" class="flex h-full w-full flex-col rounded-xl bg-paper p-5 text-left transition-colors hover:bg-line" @click="play(n.courseId, n.lessonNo, n.seconds)">
              <span class="line-clamp-3">{{ n.text }}</span>
              <span class="mt-auto flex items-center gap-2 pt-3 text-note text-ink-2"><StationCode :course-id="n.courseId" />章節 {{ n.lesson }}</span>
            </button>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
