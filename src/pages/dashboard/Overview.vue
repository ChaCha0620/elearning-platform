<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import StudyHeatmap from '../../components/common/StudyHeatmap.vue'
import SkillBar from '../../components/skill/SkillBar.vue'
import SkillRadar from '../../components/skill/SkillRadar.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useDirection } from '../../composables/useDirection.js'
import { useFit } from '../../composables/useFit.js'
import { useNextStep } from '../../composables/useNextStep.js'
import { getLessons } from '../../data/curriculum.js'
import { useLearningStore } from '../../stores/learning.js'
import { useNotesStore } from '../../stores/notes.js'
import { useProfileStore } from '../../stores/profile.js'
import { useRewardsStore } from '../../stores/rewards.js'
import { useScheduleStore } from '../../stores/schedule.js'
import { getAgenda, getMissed } from '../../utils/agenda.js'
import { getCoursesForGap, getEstimatedGain, getHelpfulCourses, getPathMastery, getTopGaps } from '../../utils/skillAnalysis.js'

const router = useRouter()
const { userName } = useAuth()
const learning = useLearningStore()
const notes = useNotesStore()
const profile = useProfileStore()
const rewards = useRewardsStore()
const schedule = useScheduleStore()
const { decided, path, domain } = useDirection()
const { user } = useFit()
const step = useNextStep()

const hour = new Date().getHours()
const greeting = hour < 5 ? '夜深了' : hour < 11 ? '早安' : hour < 18 ? '午安' : '晚安'
const enrolled = computed(() => learning.enrolledCourses)
const hasCourses = computed(() => enrolled.value.length > 0)

/* 新帳號的起步清單，三項都完成後換成本週目標 */
const starters = computed(() => [
  { done: decided.value, title: '找到方向', to: { name: 'home', query: { quiz: 1 } } },
  { done: hasCourses.value, title: '選第一門課', to: { name: 'search' } },
  { done: Boolean(schedule.plan), title: '排進行事曆', to: { name: 'schedule' } }
])
const started = computed(() => starters.value.every((s) => s.done))

const weekHours = computed(() => learning.hoursThisWeek)
const goalPercent = computed(() => Math.min(100, Math.round((weekHours.value / profile.weeklyGoal) * 100)))

const agenda = computed(() => getAgenda(schedule.currentPlan, learning))
const missed = computed(() => getMissed(schedule.currentPlan, learning).length)
const colorOf = (id) => schedule.currentPlan.courses.find((c) => c.id === id)?.color
const play = (courseId, lesson, t) => router.push({ name: 'coursePlayer', params: { id: courseId }, query: { lesson, t } })

/* 缺口最大的三項；手上有課能補就先上，沒有才建議選課 */
const dimensions = computed(() => user.value.dimensionsOf(path.value))
const gaps = computed(() => getTopGaps(dimensions.value).map((g) => {
  const mine = getHelpfulCourses(path.value, g.key, enrolled.value)[0]
  if (mine) return { ...g, course: mine, gain: getEstimatedGain(mine, path.value, g.key, g.base), mine: true }
  const next = getCoursesForGap(path.value, { enrolled: enrolled.value, user: user.value, skillKey: g.key, count: 1 })[0]
  return { ...g, course: next?.course, gain: next?.gain }
}))

const unfinished = computed(() => enrolled.value.filter((c) => c.status !== 'completed').sort((a, b) => b.progress - a.progress))
const finished = computed(() => enrolled.value.length - unfinished.value.length)
const recentNotes = computed(() => [...notes.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map((n) => ({
  ...n, course: enrolled.value.find((c) => c.id === n.courseId)?.title, lesson: getLessons(n.courseId).find((l) => l.no === n.lessonNo)?.label
})))
const nextBadge = computed(() => rewards.badges.filter((b) => b.status === 'locked').sort((a, b) => b.progress - a.progress)[0])
</script>

<template>
  <div class="flex flex-col gap-5 md:gap-6">
    <header>
      <h1 class="page-title">{{ greeting }}，{{ userName }}</h1>
      <p class="page-desc">{{ learning.currentStreak ? `已經連續學習 ${learning.currentStreak} 天，今天也前進一點吧。` : hasCourses ? '完成一個章節，開始累積你的連續學習天數。' : '從這裡開始，一步一步把學習計畫排起來。' }}</p>
    </header>

    <div class="grid gap-5 md:gap-6 xl:grid-cols-[1.7fr_1fr]">
      <section aria-label="下一步" class="flex flex-col rounded-2xl bg-[#0D2238] p-6 text-white md:p-7">
        <p class="text-[13px] font-semibold text-[#8FB8F0]">下一步・{{ step.kicker }}</p>
        <h2 class="mt-2 text-[22px] font-black leading-[31px] tracking-[-0.4px]">{{ step.title }}</h2>
        <p class="mt-1.5 max-w-[560px] text-[14px] leading-[22px] text-white/75">{{ step.text }}</p>
        <div class="mt-auto pt-5">
          <div v-if="step.course" class="mb-4 flex items-center gap-3 text-[13px] text-white/75">
            <span class="h-2 flex-1 overflow-hidden rounded-full bg-white/15"><span class="block h-full rounded-full bg-[#60A5FA] transition-all duration-700" :style="{ width: step.course.progress + '%' }"></span></span>
            {{ step.course.completedChapters }} / {{ step.course.totalChapters }} 章
          </div>
          <div class="flex flex-wrap gap-2.5">
            <router-link v-for="(a, i) in step.actions" :key="a.label" :to="a.to" class="inline-flex min-h-11 items-center rounded-xl px-5 text-[14px] font-bold transition-all hover:-translate-y-0.5"
              :class="i ? 'border border-white/35 hover:bg-white/10' : 'bg-[#2563EB] hover:bg-[#1D4FD7]'"><i v-if="step.course" class="fa-solid fa-play mr-1.5 text-[11px]"></i>{{ a.label }}</router-link>
          </div>
        </div>
      </section>

      <section v-if="started" class="panel flex flex-col">
        <div class="flex items-center justify-between">
          <h2 class="panel-title">本週目標</h2>
          <router-link :to="{ name: 'settings' }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#3672B5] hover:underline">調整</router-link>
        </div>
        <p class="mt-3 text-[32px] font-black leading-none text-[#111]">{{ weekHours.toFixed(1) }}<span class="ml-1 text-[14px] font-semibold text-[#666]">/ {{ profile.weeklyGoal }} 小時</span></p>
        <div class="mt-4 h-2 overflow-hidden rounded-full bg-[#E5E7EB]"><div class="h-full rounded-full transition-all duration-700" :class="goalPercent >= 100 ? 'bg-[#1A5C3A]' : 'bg-[#3672B5]'" :style="{ width: goalPercent + '%' }"></div></div>
        <p class="my-3 text-[13px] text-[#666]">{{ goalPercent >= 100 ? '本週目標達成！' : `還差 ${(profile.weeklyGoal - weekHours).toFixed(1)} 小時` }}</p>
        <router-link v-if="nextBadge" :to="{ name: 'achievements' }" class="mt-4 flex items-center gap-3 rounded-xl bg-[#FFFBEC] px-4 py-3 text-[13px] text-[#7A5008] transition-colors hover:bg-[#FFF5D6] xl:mt-auto">
          <span class="text-[18px] leading-none" aria-hidden="true">{{ nextBadge.symbol }}</span>
          <span class="min-w-0"><b class="block">快解鎖：{{ nextBadge.name }}</b>{{ nextBadge.remainText }}</span>
        </router-link>
      </section>
      <section v-else class="panel">
        <h2 class="panel-title">開始使用</h2>
        <ol class="mt-3 space-y-2">
          <li v-for="(s, i) in starters" :key="s.title">
            <component :is="s.done ? 'div' : 'router-link'" v-bind="s.done ? {} : { to: s.to }" class="flex min-h-12 items-center gap-3 rounded-xl border px-4 text-[14px] font-semibold"
              :class="s.done ? 'border-[#D4EFE1] bg-[#F3FAF6] text-[#1A5C3A]' : 'border-[#E4E6EA] text-[#111] transition-colors hover:border-[#3672B5]'">
              <span class="grid size-6 place-items-center rounded-full text-[12px] text-white" :class="s.done ? 'bg-[#1A5C3A]' : 'bg-[#1B3A5C]'"><i v-if="s.done" class="fa-solid fa-check"></i><template v-else>{{ i + 1 }}</template></span>
              {{ s.title }}<span v-if="s.done" class="sr-only">（已完成）</span><i v-else class="fa-solid fa-chevron-right ml-auto text-[11px] text-[#6E6E6E]"></i>
            </component>
          </li>
        </ol>
      </section>
    </div>

    <div v-if="hasCourses" class="grid gap-5 md:gap-6 xl:grid-cols-2">
      <section class="panel">
        <div class="flex items-center justify-between">
          <h2 class="panel-title">{{ agenda.isToday ? '今天的課' : '接下來的課' }}</h2>
          <router-link :to="{ name: 'schedule' }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#3672B5] hover:underline">完整課表</router-link>
        </div>
        <router-link v-if="missed" :to="{ name: 'schedule' }" class="mt-3 flex items-center justify-between rounded-xl bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#991B1B]"><span>有 {{ missed }} 個時段已經過了、還沒上完</span><b>重新排課 →</b></router-link>
        <ul v-if="agenda.items.length" class="mt-3 flex flex-col gap-2">
          <li v-for="item in agenda.items" :key="item.key">
            <button type="button" class="flex w-full items-center gap-3 rounded-xl border border-[#E4E6EA] px-4 py-3 text-left transition-colors hover:bg-[#F8F9FA]" @click="play(item.courseId, item.lessonNo)">
              <span class="h-9 w-1 shrink-0 rounded-full" :style="{ backgroundColor: colorOf(item.courseId) }"></span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[14px] font-bold text-[#111]">{{ item.title }}</span>
                <span class="block truncate text-[12px] text-[#666]">{{ item.chapter }}</span>
              </span>
              <span class="shrink-0 text-right text-[12px] leading-[18px] text-[#555]"><template v-if="!agenda.isToday">{{ item.dateLabel }}<br></template>{{ item.timeRange }}</span>
              <i v-if="item.done" class="fa-solid fa-circle-check text-[#1A5C3A]" role="img" aria-label="已完成"></i>
            </button>
          </li>
        </ul>
        <div v-else class="py-7 text-center">
          <p class="text-[14px] text-[#666]">{{ schedule.plan ? '課表上的章節都完成了' : '選好每週有空的時段，系統會把章節排進去' }}</p>
          <router-link :to="{ name: 'schedule' }" class="btn mt-4">{{ schedule.plan ? '重新安排' : '安排學習時間' }}</router-link>
        </div>
      </section>

      <section class="panel">
        <div class="flex items-center justify-between">
          <h2 class="panel-title">學習完成進度</h2>
          <router-link :to="{ name: 'myCourses' }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#3672B5] hover:underline">已購課程</router-link>
        </div>
        <p class="mt-1 text-[13px] text-[#666]">{{ enrolled.length }} 門課，完成 {{ finished }} 門</p>
        <ul class="mt-3 space-y-3">
          <li v-for="c in unfinished.slice(0, 4)" :key="c.id">
            <p class="flex items-baseline justify-between gap-3 text-[13px]"><router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="min-w-0 truncate font-semibold text-[#111] hover:text-[#2D5F97] hover:underline">{{ c.title }}</router-link><span class="shrink-0 text-[#555]">{{ c.progress }}%</span></p>
            <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]"><div class="h-full rounded-full bg-[#3672B5] transition-all duration-700" :style="{ width: c.progress + '%' }"></div></div>
          </li>
        </ul>
      </section>
    </div>

    <section v-if="hasCourses || decided" class="panel">
      <div class="flex items-center justify-between gap-3">
        <h2 class="panel-title">{{ domain.label }}：能力與缺口</h2>
        <router-link :to="{ name: 'skillMetrics' }" class="inline-flex min-h-9 shrink-0 items-center text-[13px] font-medium text-[#3672B5] hover:underline">看能力指標</router-link>
      </div>
      <p class="mt-1 text-[13px] text-[#666]">掌握度 {{ getPathMastery(dimensions) }}%{{ decided ? '' : '。還沒設定方向，先顯示你目前最強的領域' }}</p>
      <div class="mt-4 grid items-center gap-6 xl:grid-cols-2">
        <SkillRadar :dimensions="dimensions" :color="domain.color" :title="domain.label" />
        <div>
          <h3 class="text-[14px] font-bold text-[#111]">{{ gaps.length ? '離目標最遠的能力' : '這個領域的能力都達標了' }}</h3>
          <ul class="mt-3 space-y-4">
            <li v-for="g in gaps" :key="g.key" class="rounded-xl bg-[#F8F9FA] px-4 py-3.5">
              <p class="flex justify-between gap-3 text-[13px]"><b class="text-[#111]">{{ g.label }}</b><span class="shrink-0 text-[#555]">{{ g.current }} / {{ g.target }}</span></p>
              <SkillBar class="mt-2.5" :current="g.current" :target="g.target" :after="Math.min(100, g.current + (g.gain || 0))" :label="g.label" :color="domain.color" />
              <p v-if="g.course" class="mt-2.5 text-[13px] text-[#555]">{{ g.mine ? '上完' : '可以選' }}<router-link :to="{ name: 'courseDetail', params: { id: g.course.id } }" class="font-semibold text-[#2D5F97] hover:underline">「{{ g.course.title }}」</router-link>，約 +{{ g.gain }} 分</p>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <div v-if="hasCourses" class="grid gap-5 md:gap-6 xl:grid-cols-2">
      <section class="panel">
        <h2 class="panel-title">學習紀錄</h2>
        <p class="mt-1 text-[13px] text-[#666]">每天完成的章節數。本月 {{ learning.completedThisMonth }} 章，最長連續 {{ learning.longestStreak }} 天</p>
        <StudyHeatmap class="mt-4" :counts="learning.dailyCounts" />
      </section>
      <section class="panel">
        <div class="flex items-center justify-between">
          <h2 class="panel-title">最近的筆記</h2>
          <router-link v-if="recentNotes.length" :to="{ name: 'allNotes' }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#3672B5] hover:underline">全部筆記</router-link>
        </div>
        <ul v-if="recentNotes.length" class="mt-3 space-y-2">
          <li v-for="n in recentNotes" :key="n.id">
            <button type="button" class="w-full rounded-xl bg-[#F8F9FA] px-4 py-3 text-left transition-colors hover:bg-[#EEF2F7]" @click="play(n.courseId, n.lessonNo, n.seconds)">
              <span class="line-clamp-2 text-[13px] leading-5 text-[#222]">{{ n.text }}</span>
              <span class="mt-1 block truncate text-[12px] text-[#666]">{{ n.lesson }} · {{ n.course }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="py-8 text-center text-[13px] text-[#666]">上課時在影片下方輸入，就會記下當時的時間點。</p>
      </section>
    </div>
  </div>
</template>
