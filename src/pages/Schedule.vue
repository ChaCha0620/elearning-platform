<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import ScheduleEmpty from '../components/schedule/ScheduleEmpty.vue'
import ScheduleHero from '../components/schedule/ScheduleHero.vue'
import ScheduleCalendar from '../components/schedule/ScheduleCalendar.vue'
import SchedulePlanDialog from '../components/schedule/SchedulePlanDialog.vue'
import { useScheduleStore } from '../stores/schedule.js'
import { useLearningStore } from '../stores/learning.js'
import { useToast } from '../composables/useToast.js'
import { blockLesson, getMissed, toICS } from '../utils/agenda.js'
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

/* 這一週排了幾小時、已完成幾格 */
const weekSummary = computed(() => {
  const blocks = (planResult.value?.blocks || []).filter((b) => b.weekOffset === calendarWeekOffset.value)
  const done = blocks.filter((b) => b.lessonNos.every((no) => learning.isLessonDone(b.courseId, no))).length
  return blocks.length ? `排了 ${blocks.length} 小時，完成 ${done} 個時段` : '這週沒有排課'
})

// Dialog start step: first time → 1, after schedule exists → 3
const dialogStartStep = computed(() => hasSchedule.value ? 3 : 1)

const preset = ref('')
function openDialog(key = '') {
  preset.value = key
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
  return `${year} 年第 ${week} 週`
})

const calendarTotalWeeks = computed(() => {
  const last = Math.max(0, ...(planResult.value?.blocks || []).map(b => b.weekOffset))
  return Math.max(last, thisWeekOffset.value) + 1
})

/* 時段已過但章節還沒完成 */
const missedCount = computed(() => getMissed(planResult.value, learning).length)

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
  /* 只列出整份課表用得到的時間，中間沒排課的空檔不佔畫面 */
  const hours = [...new Set(allBlocks.map(b => b.startHour))].sort((a, b) => a - b)
  timeSlots.value = hours.map(h => String(h).padStart(2, '0') + ':00')
  courseBlocks.value = blocks.map((b, i) => ({
    id: i + 1,
    block: b,
    dayIndex: b.dayIdx,
    startSlotIndex: hours.indexOf(b.startHour),
    spanSlots: b.span,
    title: b.title,
    chapter: b.chapter || '',
    timeRange: b.timeRange,
    courseId: b.courseId,
    done: b.lessonNos.every(no => learning.isLessonDone(b.courseId, no))
  }))
  legends.value = [...new Map(blocks.map(b => [b.courseId, { label: b.title, courseId: b.courseId }])).values()]
}

function onPlanCompleted(result) {
  window.scrollTo({ top: 0 })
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

const timeSlots = ref([])

/* ── Course blocks on calendar ── (empty by default, populated from plan) */
const courseBlocks = ref([])

const legends = ref([])

/* 進頁面時還原儲存的課表；換週或重新排課時重畫 */
watch([planResult, calendarWeekOffset, () => learning.completions], () => {
  buildCalendarFromBlocks(planResult.value?.blocks || [], calendarWeekOffset.value)
}, { immediate: true, deep: true })


</script>

<template>
  <div class="flex flex-col gap-6">
    <ScheduleHero :weekLabel="weekLabel" :description="weekSummary" :hasSchedule="hasSchedule" @plan="openDialog()" />
    <ScheduleEmpty v-if="!hasSchedule" @preset="openDialog" @custom="openDialog()" />

    <!-- 進度落後提醒 -->
    <div v-if="missedCount" role="status" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-sun-soft px-5 py-4">
      <p class="max-w-[40em]"><b>有 {{ missedCount }} 個時段過了還沒上，沒關係。</b>重新排課會把剩下的章節從現在往後排，已完成的不受影響。</p>
      <button type="button" class="btn" @click="openDialog()">重新排課</button>
    </div>

    <ScheduleCalendar v-if="hasSchedule" :days="days" :timeSlots="timeSlots" :courseBlocks="courseBlocks" :legends="legends"
      :currentWeekOffset="calendarWeekOffset" :totalWeeks="calendarTotalWeeks" @prev-week="calendarPrevWeek"
      @next-week="calendarNextWeek" @this-week="calendarWeekOffset = thisWeekOffset" @open="openBlock"
      :thisWeekOffset="thisWeekOffset" />

    <div v-if="hasSchedule" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5">
      <p class="text-ink-2">每週 {{ planResult.weeklyHours }} 小時，{{ planResult.courses.length }} 門課程，共 {{ calendarTotalWeeks }} 週。點時段可以直接上那一格的課。</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-ghost" @click="exportICS">匯出行事曆</button>
        <button type="button" class="btn btn-ghost !text-bad" @click="confirmingClear = true">清除課表</button>
      </div>
    </div>

    <SchedulePlanDialog v-if="isPlanDialogOpen" :preset="preset" :startStep="dialogStartStep" :savedPlan="planResult"
      @close="isPlanDialogOpen = false" @completed="onPlanCompleted" />
    <ConfirmDialog v-if="confirmingClear" title="清除整份課表？" body="學習進度不會受影響，之後可以重新安排。" action="清除課表"
      @confirm="clearPlan" @cancel="confirmingClear = false" />
  </div>
</template>
