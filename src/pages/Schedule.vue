<script setup>
import { ref, computed, watch } from 'vue'
import HeaderLoggedIn from '../components/common/HeaderLoggedIn.vue'
import Footer from '../components/common/Footer.vue'
import ScheduleSidebar from '../components/schedule/ScheduleSidebar.vue'
import ScheduleHero from '../components/schedule/ScheduleHero.vue'
import ScheduleCalendar from '../components/schedule/ScheduleCalendar.vue'
import SchedulePlanDialog from '../components/schedule/SchedulePlanDialog.vue'
import { useScheduleStore } from '../stores/schedule.js'
import { useLearningStore } from '../stores/learning.js'
import { addDays, isoWeek, mondayOf, parseDateKey, toDateKey, weeksBetween } from '../utils/week.js'

/* ── Plan dialog ── */
const isPlanDialogOpen = ref(false)
const schedule = useScheduleStore()
const learning = useLearningStore()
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
    const end = addDays(planStart.value, b.weekOffset * 7 + b.dayIdx)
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

/* ── Tip banner ── */
const showTip = ref(true)

// Default: time slots starting from 07:00
const defaultSlots = Array.from({ length: 17 }, (_, i) => String(i + 7).padStart(2, '0') + ':00')
const timeSlots = ref([...defaultSlots])

/* ── Course blocks on calendar ── (empty by default, populated from plan) */
const courseBlocks = ref([])

const legends = ref([])

/* 進頁面時還原儲存的課表；換週或重新排課時重畫 */
watch([planResult, calendarWeekOffset], () => {
  buildCalendarFromBlocks(planResult.value?.blocks || [], calendarWeekOffset.value)
}, { immediate: true })


</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA]">
    <!-- Header -->
    <HeaderLoggedIn userName="小凌" />

    <!-- Body: sidebar + content -->
    <div class="flex pt-20">
      <!-- Sidebar -->
      <ScheduleSidebar userName="小凌" activeItem="我的課表" />

      <!-- Main content -->
      <main class="min-w-0 flex-1 px-4 pb-9 pt-20 md:px-8 lg:ml-[260px] lg:px-16 lg:py-5">
        <div class="mx-auto flex max-w-[1120px] flex-col gap-5">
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

          <!-- Tip banner -->
          <div v-if="showTip && hasSchedule"
            class="flex items-center justify-between rounded-[10px] border border-[#F5D87A] bg-[#FFFBEC] px-[17px] py-[11px]">
            <p class="text-[13px] text-[#7A5500]">
              <span class="font-bold">提示：</span>如果想要重新編輯行事曆，請按上方的「編輯安排學習時間」按鈕，即可調整課程與時段。
            </p>
            <button
              class="shrink-0 text-[12px] font-medium text-[#B07A20] transition-colors duration-150 hover:text-[#7A5500]"
              @click="showTip = false">
              知道了 ×
            </button>
          </div>

          <!-- Calendar -->
          <ScheduleCalendar :days="days" :timeSlots="timeSlots" :courseBlocks="courseBlocks" :legends="legends"
            :currentWeekOffset="calendarWeekOffset" :totalWeeks="calendarTotalWeeks" @prev-week="calendarPrevWeek"
            @next-week="calendarNextWeek" />
        </div>
      </main>
    </div>

    <!-- Plan Dialog -->
    <SchedulePlanDialog v-if="isPlanDialogOpen" :startStep="dialogStartStep" :savedPlan="planResult"
      @close="isPlanDialogOpen = false" @completed="onPlanCompleted" />

    <!-- Plan result banner -->
    <div v-if="planResult" class="px-4 md:px-8 lg:ml-[260px] lg:px-16">
      <div class="mx-auto mb-4 max-w-[1120px] rounded-xl border border-[#D4EFDF] bg-[#EAFAF1] px-5 py-4">
        <div class="flex items-center gap-2">
          <span class="flex size-6 items-center justify-center rounded-full bg-[#1A5C3A] text-xs text-white">✓</span>
          <p class="text-[13px] font-bold text-[#1A5C3A]">學習計畫已建立！</p>
        </div>
        <p class="mt-2 text-[12px] text-[#555]">每週排入 {{ planResult.weeklyHours }} 小時，共 {{ planResult.courses.length }}
          門課程。課表已同步至行事曆。</p>
      </div>
    </div>

    <!-- Footer -->
    <div class="lg:ml-[260px]">
      <Footer />
    </div>
  </div>
</template>
