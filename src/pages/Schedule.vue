<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import ScheduleHero from '../components/schedule/ScheduleHero.vue'
import ScheduleCalendar from '../components/schedule/ScheduleCalendar.vue'
import SchedulePlanDialog from '../components/schedule/SchedulePlanDialog.vue'
import { useScheduleStore } from '../stores/schedule.js'
import { useLearningStore } from '../stores/learning.js'
import { useToast } from '../composables/useToast.js'
import { blockLesson, blockStart, toICS } from '../utils/agenda.js'
import { downloadFile } from '../utils/format.js'
import { addDays, isoWeek, mondayOf, parseDateKey, toDateKey, weeksBetween } from '../utils/week.js'

/* ── Plan dialog ── */
const isPlanDialogOpen = ref(false)
const schedule = useScheduleStore()
const learning = useLearningStore()
const router = useRouter()
const { toast } = useToast()
const planResult = computed(() => schedule.currentPlan)

const hasSchedule = computed(() => planResult.value != null)

// Dynamic hero description — only show after scheduling
const heroDescription = computed(() => {
  if (!hasSchedule.value) return ''
  const r = planResult.value
  const courseTitles = (r.courses || []).map(c => c.title)
  if (courseTitles.length === 0) return ''
  // Build a concise weekly goal
  if (courseTitles.length === 1) {
    return `本週目標：完成 ${courseTitles[0]} 課程進度`
  }
  return `本週目標：完成 ${courseTitles[0]} + ${courseTitles[1]}`
})

// Dynamic study hours — sum current week block hours
const heroStudyHours = computed(() => {
  if (!planResult.value || !planResult.value.blocks) return '0'
  const blocks = planResult.value.blocks.filter(b => (b.weekOffset ?? 0) === calendarWeekOffset.value)
  const total = blocks.reduce((sum, b) => sum + (b.span || 0), 0)
  return String(total)
})

// Dynamic study goal
const heroStudyGoal = computed(() => {
  if (!planResult.value) return ''
  return `目標 ${planResult.value.weeklyHours || 0} 小時`
})

// Dialog start step: first time → 1, after schedule exists → 3
const dialogStartStep = computed(() => hasSchedule.value ? 3 : 1)

function openDialog() {
  isPlanDialogOpen.value = true
}

/* ── Calendar week navigation ── */
/* 第 0 週＝課表建立那一週；進頁面時直接翻到今天所在的那一週 */
const planStart = computed(() => (planResult.value ? parseDateKey(planResult.value.startDate) : mondayOf(new Date())))
const thisWeekOffset = computed(() => Math.max(0, weeksBetween(planStart.value, new Date())))
const calendarWeekOffset = ref(thisWeekOffset.value)

const calendarWeekStart = computed(() => addDays(planStart.value, calendarWeekOffset.value * 7))

const weekLabel = computed(() => {
  const { year, week } = isoWeek(calendarWeekStart.value)
  return `${year} 年 第 ${week} 週`
})

const calendarTotalWeeks = computed(() => {
  const last = Math.max(0, ...(planResult.value?.blocks || []).map(b => b.weekOffset))
  return Math.max(last, thisWeekOffset.value) + 1
})

/* 時段已過但章節還沒完成 */
const missedCount = computed(() => {
  const now = new Date()
  return (planResult.value?.blocks || []).filter(b => {
    const end = blockStart(planResult.value, b)
    end.setHours(b.startHour + b.span)
    return end < now && !b.lessonNos.every(no => learning.isLessonDone(b.courseId, no))
  }).length
})

const days = computed(() => {
  const dayLabels = ['週一', '週二', '週三', '週四', '週五', '週六', '週日']
  const today = toDateKey(new Date())
  return dayLabels.map((label, i) => {
    const d = addDays(calendarWeekStart.value, i)
    return {
      dayLabel: label,
      dateNum: String(d.getDate()),
      dateSuffix: `/${d.getMonth() + 1}`,
      isToday: toDateKey(d) === today
    }
  })
})

function buildCalendarFromBlocks(allBlocks, weekOff) {
  const blocks = allBlocks.filter(b => (b.weekOffset ?? 0) === weekOff)
  if (blocks.length === 0) {
    timeSlots.value = [...defaultSlots]
    courseBlocks.value = []
    legends.value = []
    return
  }
  let minH = 24, maxH = 0
  for (const b of blocks) {
    if (b.startHour < minH) minH = b.startHour
    const end = b.startHour + b.span
    if (end > maxH) maxH = end
  }
  minH = Math.max(0, minH - 1)
  maxH = Math.min(23, maxH + 1)
  const slots = []
  for (let h = minH; h <= maxH; h++) slots.push(String(h).padStart(2, '0') + ':00')
  timeSlots.value = slots
  courseBlocks.value = blocks.map((b, i) => ({
    id: i + 1,
    block: b,
    dayIndex: b.dayIdx,
    startSlotIndex: b.startHour - minH,
    offsetPx: 0,
    spanSlots: b.span,
    title: b.title || b.shortTitle,
    chapter: b.chapter || '',
    timeRange: b.timeRange,
    color: b.color,
    done: b.lessonNos.every(no => learning.isLessonDone(b.courseId, no))
  }))
  const seen = new Set()
  legends.value = blocks.filter(b => {
    const key = b.shortTitle || b.title
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).map(b => ({ label: (b.shortTitle || b.title) + ' 課程', color: b.color }))
}

function onPlanCompleted(result) {
  schedule.savePlan(result)
  isPlanDialogOpen.value = false
  calendarWeekOffset.value = result.blocks[0]?.weekOffset ?? 0
  toast(`課表已建立，共 ${result.blocks.length} 個時段`)
}

/* 點課表方塊直接上那一格的課 */
function openBlock(b) {
  router.push({ name: 'coursePlayer', params: { id: b.courseId }, query: { lesson: blockLesson(b, learning) } })
}

function exportICS() {
  downloadFile('學易點課表.ics', toICS(planResult.value), 'text/calendar;charset=utf-8')
  toast('已下載行事曆檔，可匯入 Google 日曆或 Apple 行事曆')
}

const confirmingClear = ref(false)
function clearPlan() {
  confirmingClear.value = false
  schedule.clearPlan()
  calendarWeekOffset.value = 0
  toast('課表已清除')
}

function calendarPrevWeek() {
  if (calendarWeekOffset.value > 0) {
    calendarWeekOffset.value--
  }
}

function calendarNextWeek() {
  if (calendarWeekOffset.value < calendarTotalWeeks.value - 1) {
    calendarWeekOffset.value++
  }
}

// Default: time slots starting from 07:00
const defaultSlots = Array.from({ length: 17 }, (_, i) => String(i + 7).padStart(2, '0') + ':00')
const timeSlots = ref([...defaultSlots])

/* ── Course blocks on calendar ── (empty by default, populated from plan) */
const courseBlocks = ref([])

const legends = ref([])

/* 進頁面時還原儲存的課表；換週或重新排課時重畫 */
watch([planResult, calendarWeekOffset, () => learning.completions], () => {
  buildCalendarFromBlocks(planResult.value?.blocks || [], calendarWeekOffset.value)
}, { immediate: true, deep: true })


</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Hero -->
    <ScheduleHero :weekLabel="weekLabel" title="你的本週學習排程" :description="heroDescription"
      :studyHours="heroStudyHours" :studyGoal="heroStudyGoal" :completedUnits="learning.completedThisMonth" unitsNote="本月累計"
      :streakDays="learning.currentStreak" :hasSchedule="hasSchedule" @plan="openDialog" />

    <!-- 進度落後提醒 -->
    <div v-if="missedCount" role="status"
      class="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] px-[17px] py-[11px]">
      <p class="text-[13px] text-[#991B1B]">
        <span class="font-bold">有 {{ missedCount }} 個時段已過、章節還沒完成。</span>重新排課會從現在開始安排剩下的章節。
      </p>
      <button class="shrink-0 rounded-lg bg-[#991B1B] px-3 py-1.5 text-[12px] font-semibold text-white" @click="openDialog">
        重新排課
      </button>
    </div>

    <!-- Calendar -->
    <ScheduleCalendar :days="days" :timeSlots="timeSlots" :courseBlocks="courseBlocks" :legends="legends"
      :currentWeekOffset="calendarWeekOffset" :totalWeeks="calendarTotalWeeks" @prev-week="calendarPrevWeek"
      @next-week="calendarNextWeek" @this-week="calendarWeekOffset = thisWeekOffset" @open="openBlock"
      :thisWeekOffset="thisWeekOffset" />

    <div v-if="hasSchedule" class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4EFDF] bg-[#EAFAF1] px-5 py-4">
      <p class="text-[13px] text-[#1A5C3A]">
        <b>每週 {{ planResult.weeklyHours }} 小時 · {{ planResult.courses.length }} 門課程 · 共 {{ calendarTotalWeeks }} 週。</b>點方塊可以直接上那一格的課。
      </p>
      <div class="flex gap-2">
        <button class="btn btn-ghost !py-2" @click="exportICS"><i class="fa-regular fa-calendar-plus"></i>匯出行事曆</button>
        <button class="btn btn-ghost !py-2 !text-[#C0392B]" @click="confirmingClear = true">清除課表</button>
      </div>
    </div>

    <SchedulePlanDialog v-if="isPlanDialogOpen" :startStep="dialogStartStep" :savedPlan="planResult"
      @close="isPlanDialogOpen = false" @completed="onPlanCompleted" />
    <ConfirmDialog v-if="confirmingClear" title="清除整份課表？" body="學習進度不會受影響，之後可以重新安排。" action="清除課表"
      @confirm="clearPlan" @cancel="confirmingClear = false" />
  </div>
</template>
