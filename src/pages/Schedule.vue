<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import ScheduleCalendar from '../components/schedule/ScheduleCalendar.vue'
import ScheduleHero from '../components/schedule/ScheduleHero.vue'
import SchedulePlanDialog from '../components/schedule/SchedulePlanDialog.vue'
import { useToast } from '../composables/useToast.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { useScheduleStore } from '../stores/schedule.js'
import { blockLesson, blockStart, getMissed, toICS } from '../utils/agenda.js'
import { HOURS, WEEKDAYS } from '../utils/coursePlan.js'
import { downloadFile } from '../utils/format.js'
import { addDays, isoWeek, mondayOf, parseDateKey, toDateKey, weeksBetween } from '../utils/week.js'

const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const schedule = useScheduleStore()
const { toast } = useToast()

const now = new Date()
const plan = computed(() => schedule.currentPlan)
const unfinished = computed(() => learning.enrolledCourses.filter((c) => c.status !== 'completed'))
/* 已經買了、但還沒排進課表的課 */
const unplanned = computed(() => (plan.value ? unfinished.value.filter((c) => !plan.value.courses.some((x) => x.id === c.id)) : []))

/* ── 週次：第 0 週＝課表建立那一週，進頁面時翻到今天所在的那一週 ── */
const start = computed(() => (plan.value ? parseDateKey(plan.value.startDate) : mondayOf(now)))
const thisWeek = computed(() => Math.max(0, weeksBetween(start.value, now)))
const weeks = computed(() => Math.max(plan.value?.blocks.at(-1)?.weekOffset ?? 0, thisWeek.value) + 1)
const week = ref(thisWeek.value)
const days = computed(() => WEEKDAYS.map((name, i) => {
  const d = addDays(start.value, week.value * 7 + i)
  return { label: `週${name}`, day: d.getDate(), month: d.getMonth() + 1, isToday: toDateKey(d) === toDateKey(now) }
}))

const blocksOf = (w) => (plan.value?.blocks || []).filter((b) => b.weekOffset === w)
const blocks = computed(() => blocksOf(week.value).map((b) => ({
  ...b, color: plan.value.courses.find((c) => c.id === b.courseId).color, done: b.lessonNos.every((no) => learning.isLessonDone(b.courseId, no))
})))
const hours = computed(() => {
  const used = HOURS.filter((h) => plan.value?.blocks.some((b) => b.startHour === h))
  return used.length ? used : HOURS.slice(-6)
})

/* ── 標題區 ── */
const weekLabel = computed(() => { const { year, week: n } = isoWeek(now); return `${year} 年 第 ${n} 週` })
const description = computed(() => {
  if (!plan.value) return unfinished.value.length ? '選好每週有空的時段，系統會把章節排進去。' : '目前沒有要上的課，先選一門再來安排時間。'
  const titles = [...new Set(blocksOf(thisWeek.value).map((b) => b.title))]
  if (!titles.length) return '這週沒有排課。'
  return `本週目標：${titles.slice(0, 2).join(' + ')}${titles.length > 2 ? ` 等 ${titles.length} 門課` : ''}`
})
const stats = computed(() => [
  { label: '本週學習', value: blocksOf(thisWeek.value).length, unit: '小時', note: plan.value ? `目標 ${profile.weeklyGoal} 小時` : '尚未設定' },
  { label: '完成單元', value: learning.completedThisMonth, unit: '', note: '本月累計' },
  { label: '連續學習', value: learning.currentStreak, unit: '天', note: `最長 ${learning.longestStreak} 天` }
])
const action = computed(() => (!unfinished.value.length ? '先選一門課' : plan.value ? '編輯安排學習時間' : '開始安排學習時間'))

/* ── 排課視窗 ── */
const dialog = ref(null)
function openDialog(preselect = []) {
  if (unfinished.value.length) dialog.value = { preselect }
  else router.push({ name: 'search' })
}
function save(result) {
  dialog.value = null
  schedule.savePlan(result)
  profile.setWeeklyHours(result.weeklyHours)
  week.value = result.blocks[0]?.weekOffset ?? 0
  window.scrollTo({ top: 0, behavior: 'smooth' })
  toast(`學習計畫已建立，共 ${result.blocks.length} 個時段`)
}
/* 結帳後過來：直接打開視窗並勾好剛買的課 */
onMounted(() => {
  if (!route.query.plan) return
  openDialog(String(route.query.plan).split(',').map(Number).filter((id) => learning.isOwned(id)))
  router.replace({ query: {} })
})

/* 時段已過但章節還沒完成 */
const missed = computed(() => getMissed(plan.value, learning, now).length)
const finishDate = computed(() => { const last = plan.value?.blocks.at(-1); if (!last) return ''; const d = blockStart(plan.value, last); return `${d.getMonth() + 1}/${d.getDate()}` })

/* 點課表方塊直接上那一格的課 */
const openBlock = (b) => router.push({ name: 'coursePlayer', params: { id: b.courseId }, query: { lesson: blockLesson(b, learning) } })

function exportICS() {
  downloadFile('學易點課表.ics', toICS(plan.value), 'text/calendar;charset=utf-8')
  toast('已下載行事曆檔，可匯入 Google 日曆或 Apple 行事曆')
}
const clearing = ref(false)
function clearPlan() {
  clearing.value = false
  schedule.clearPlan()
  week.value = 0
  toast('課表已清除')
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <ScheduleHero :week-label="weekLabel" :description="description" :stats="stats" :has-schedule="!!plan" :action="action" @plan="openDialog()" />

    <div v-if="missed" role="status" class="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] px-[17px] py-2.5">
      <p class="min-w-0 flex-1 basis-[240px] text-[13px] text-[#991B1B]"><b>有 {{ missed }} 個時段已經過了，章節還沒上完。</b>重新排課會從現在開始安排剩下的章節。</p>
      <button type="button" class="min-h-9 shrink-0 rounded-lg bg-[#991B1B] px-3.5 text-[13px] font-semibold text-white hover:bg-[#7F1616]" @click="openDialog()">重新排課</button>
    </div>
    <div v-else-if="plan && !profile.tips.includes('schedule')" class="flex items-center justify-between gap-3 rounded-[10px] border border-[#F5D87A] bg-[#FFFBEC] px-[17px] py-1.5">
      <p class="text-[13px] text-[#7A5008]"><b>提示：</b>點課程方塊可以直接上那一格的課；想調整課程或時段，按上方的「編輯安排學習時間」。</p>
      <button type="button" class="min-h-9 shrink-0 text-[13px] font-medium text-[#7A5008] hover:underline" @click="profile.tips.push('schedule')">知道了 ×</button>
    </div>

    <ScheduleCalendar :days="days" :hours="hours" :blocks="blocks" :week="week" :weeks="weeks" :this-week="thisWeek" @go="week = $event" @open="openBlock">
      <div v-if="!blocks.length" class="absolute inset-0 grid place-items-center p-4">
        <div class="max-w-[320px] rounded-2xl border border-[#E5E7EB] bg-white/95 px-6 py-6 text-center shadow-[0_8px_30px_rgba(27,58,92,0.08)]">
          <template v-if="plan">
            <p class="text-[15px] font-bold text-[#111]">這一週沒有排課</p>
            <button v-if="week !== plan.blocks[0]?.weekOffset && plan.blocks.length" type="button" class="btn btn-ghost mt-4" @click="week = plan.blocks.find((b) => b.weekOffset > week)?.weekOffset ?? plan.blocks.at(-1).weekOffset">看最近有課的一週</button>
          </template>
          <template v-else>
            <p class="text-[15px] font-bold text-[#111]">{{ unfinished.length ? '還沒有安排學習時間' : '還沒有要上的課' }}</p>
            <p class="mt-1.5 text-[13px] leading-[20px] text-[#666]">{{ unfinished.length ? `你有 ${unfinished.length} 門課還沒上完，三個步驟就能排好。` : '選好課之後，就能把它排進每週的時間裡。' }}</p>
            <button type="button" class="btn mt-4" @click="openDialog()">{{ action }}</button>
          </template>
        </div>
      </div>
    </ScheduleCalendar>

    <div v-if="plan" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-[#BFE3CF] bg-[#EAFAF1] px-5 py-4">
      <div class="flex min-w-0 items-start gap-3">
        <span class="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-[#1A5C3A] text-[12px] text-white"><i class="fa-solid fa-check"></i></span>
        <div class="text-[13px] text-[#1A5C3A]">
          <p class="font-bold">學習計畫：每週 {{ plan.weeklyHours }} 小時、{{ plan.courses.length }} 門課程<template v-if="finishDate">，預計 {{ finishDate }} 上完</template></p>
          <p v-if="unplanned.length" class="mt-0.5">還有 {{ unplanned.length }} 門已購課程沒排進來。<button type="button" class="-my-1 py-1 font-bold underline underline-offset-2" @click="openDialog(unplanned.map((c) => c.id))">一起排進課表</button></p>
        </div>
      </div>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost" @click="exportICS"><i class="fa-regular fa-calendar-plus"></i>匯出行事曆</button>
        <button type="button" class="btn btn-ghost !text-[#C0392B]" @click="clearing = true">清除課表</button>
      </div>
    </div>

    <SchedulePlanDialog v-if="dialog" :plan="plan" :preselect="dialog.preselect" @close="dialog = null" @save="save" />
    <ConfirmDialog v-if="clearing" title="清除整份課表？" body="學習進度不會受影響，之後可以重新安排。" action="清除課表" @confirm="clearPlan" @cancel="clearing = false" />
  </div>
</template>
