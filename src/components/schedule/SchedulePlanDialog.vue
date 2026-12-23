<script setup>
import { ref, computed } from 'vue'
import StationCode from '../common/StationCode.vue'
import StepLine from '../common/StepLine.vue'
import { getStation } from '../../data/learningPaths.js'
import { timePresets } from '../../data/timePresets.js'
import { useDialog } from '../../composables/useDialog.js'
import { useLearningStore } from '../../stores/learning.js'
import { planCourses } from '../../utils/coursePlan.js'
import { shiftBlocked } from '../../utils/scheduler.js'
import { addDays, mondayOf, parseDateKey, toDateKey, weeksBetween } from '../../utils/week.js'

const props = defineProps({
  startStep: { type: Number, default: 1 },
  /** 上次儲存的排課結果，編輯時用來還原 */
  savedPlan: { type: Object, default: null },
  /** 從空狀態選好常用時段：直接排好並停在確認步驟 */
  preset: { type: String, default: '' }
})

const emit = defineEmits(['close', 'completed'])

const currentStep = ref(props.preset ? 3 : props.startStep)

/* ═══════════════════════════════════
   Step 1 — 設定每週可用時間
   ═══════════════════════════════════ */
const weekDays = ['一', '二', '三', '四', '五', '六', '日']
const hours = Array.from({ length: 17 }, (_, i) => i + 7) // 07~23

// timeSlots[dayIndex][hour] = true/false
const timeSlots = ref(
  Array.from({ length: 7 }, () =>
    Object.fromEntries(hours.map(h => [h, false]))
  )
)

function toggleSlot(dayIdx, hour) {
  timeSlots.value[dayIdx][hour] = !timeSlots.value[dayIdx][hour]
}

// Drag selection
const isDragging = ref(false)
const dragValue = ref(false)
function startDrag(dayIdx, hour) {
  isDragging.value = true
  dragValue.value = !timeSlots.value[dayIdx][hour]
  timeSlots.value[dayIdx][hour] = dragValue.value
}
function enterSlot(dayIdx, hour) {
  if (isDragging.value) {
    timeSlots.value[dayIdx][hour] = dragValue.value
  }
}
function stopDrag() {
  isDragging.value = false
}

const totalSelectedHours = computed(() => {
  let count = 0
  for (let d = 0; d < 7; d++) {
    for (const h of hours) {
      if (timeSlots.value[d][h]) count++
    }
  }
  return count
})

const dayHours = computed(() =>
  weekDays.map((_, d) => {
    let count = 0
    for (const h of hours) {
      if (timeSlots.value[d][h]) count++
    }
    return count
  })
)

/* 常用時段 */
function applyPreset(key) {
  clearAll()
  for (const [d, from, to] of timePresets.find((p) => p.key === key).ranges) {
    for (let h = from; h < to; h++) timeSlots.value[d][h] = true
  }
}
const activePreset = computed(() => timePresets.find((p) => timeSlots.value.every((day, d) =>
  hours.every((h) => day[h] === p.ranges.some(([pd, from, to]) => pd === d && h >= from && h < to))))?.key)
function clearAll() {
  for (let d = 0; d < 7; d++) {
    for (const h of hours) timeSlots.value[d][h] = false
  }
}

/* ═══════════════════════════════════
   Step 2 — 選擇課程
   ═══════════════════════════════════ */
const learning = useLearningStore()
const hasStarted = learning.enrolledCourses.some((c) => c.status === 'in-progress')

/* 可排的課程＝已購買且還沒上完的課程 */
const courses = ref(
  learning.enrolledCourses
    .filter(c => c.status !== 'completed')
    .map((c) => ({
      id: c.id,
      title: c.title,
      progress: c.progress,
      remainHours: Math.round((c.totalHours - c.doneHours) * 10) / 10,
      /* 預先勾好正在上的課；都還沒開始就全部勾選 */
      selected: hasStarted ? c.status === 'in-progress' : true
    }))
)

function toggleCourseSelection(id) {
  const c = courses.value.find(x => x.id === id)
  if (c) c.selected = !c.selected
}

const selectedCourses = computed(() => courses.value.filter(c => c.selected))

const totalRemainHours = computed(() =>
  selectedCourses.value.reduce((sum, c) => sum + c.remainHours, 0)
)

/* ═══════════════════════════════════
   Step 3 — 自動排課 + 可封鎖時段（多週）
   ═══════════════════════════════════ */
/* 課表一律從本週開始排；重新編輯舊課表時也會換算到本週 */
const openedAt = new Date()
const startDate = mondayOf(openedAt)

const manualBlocks = ref([])
const unplacedCount = ref(0)
const blockedSlots = ref([])        // { dayIdx, hour, weekOffset }
const currentWeekOffset = ref(0)

// 課程排課優先度：數字越小越優先（1 = 最先排）
const courseWeights = ref({})

// Restore saved state when opening in edit mode (startStep === 3)
if (props.startStep === 3 && props.savedPlan) {
  const saved = props.savedPlan
  if (saved.savedTimeSlots) {
    for (let d = 0; d < 7; d++) {
      for (const h of hours) {
        timeSlots.value[d][h] = saved.savedTimeSlots[d]?.[h] === true
      }
    }
  }
  for (const c of courses.value) c.selected = saved.savedSelectedCourseIds.includes(c.id)
  blockedSlots.value = shiftBlocked(saved.savedBlockedSlots, weeksBetween(parseDateKey(saved.startDate), startDate))
  courseWeights.value = { ...saved.savedCourseWeights }
}

const weekStartDate = computed(() => addDays(startDate, currentWeekOffset.value * 7))

function getWeekDateLabel(dayIdx) {
  const d = addDays(weekStartDate.value, dayIdx)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

const weekRangeLabel = computed(() => {
  const s = weekStartDate.value
  const e = addDays(s, 6)
  return `${s.getFullYear()}/${s.getMonth() + 1}/${s.getDate()} – ${e.getMonth() + 1}/${e.getDate()}`
})

const totalWeeks = computed(() => {
  if (manualBlocks.value.length === 0) return 1
  return Math.max(...manualBlocks.value.map(b => b.weekOffset)) + 1
})

const currentWeekBlocks = computed(() =>
  manualBlocks.value.filter(b => b.weekOffset === currentWeekOffset.value)
)

function isBlocked(dayIdx, hour) {
  return blockedSlots.value.some(s => s.dayIdx === dayIdx && s.hour === hour && s.weekOffset === currentWeekOffset.value)
}

function isSlotAvailable(dayIdx, hour) {
  return timeSlots.value[dayIdx]?.[hour] === true
}

function getBlockAt(dayIdx, hour) {
  return currentWeekBlocks.value.find(b => b.dayIdx === dayIdx && b.startHour === hour)
}

/* 取得課程排課優先度（數字越小越先排），預設按選取順序 */
function getPriority(courseId) {
  return courseWeights.value[courseId] ?? null
}
/* 計算排課順序清單（按優先度排序） */
const priorityOrderedCourses = computed(() => {
  const list = selectedCourses.value.map((c, idx) => ({
    ...c,
    priority: courseWeights.value[c.id] ?? (idx + 1)
  }))
  return list.sort((a, b) => a.priority - b.priority)
})
function movePriority(courseId, direction) {
  // 取得目前排序
  const ordered = priorityOrderedCourses.value.map(c => c.id)
  const idx = ordered.indexOf(courseId)
  if (idx < 0) return
  const swapIdx = idx + direction
  if (swapIdx < 0 || swapIdx >= ordered.length) return
  // 交換兩者的優先度
  const myP = courseWeights.value[ordered[idx]] ?? (idx + 1)
  const otherP = courseWeights.value[ordered[swapIdx]] ?? (swapIdx + 1)
  courseWeights.value[ordered[idx]] = otherP
  courseWeights.value[ordered[swapIdx]] = myP
  smartSchedule()
}
/* 初始化優先度（進入 Step 3 時） */
function initPriorities() {
  const selected = selectedCourses.value
  selected.forEach((c, idx) => {
    if (courseWeights.value[c.id] == null) {
      courseWeights.value[c.id] = idx + 1
    }
  })
}

/* 點擊格子：有排課 → block it & 重排；有 X → 取消 X & 重排；空 → 無動作 */
function clickSlot(dayIdx, hour) {
  if (!isSlotAvailable(dayIdx, hour)) return
  const blocked = isBlocked(dayIdx, hour)
  if (blocked) {
    // 取消封鎖
    blockedSlots.value = blockedSlots.value.filter(s =>
      !(s.dayIdx === dayIdx && s.hour === hour && s.weekOffset === currentWeekOffset.value)
    )
    smartSchedule()
    return
  }
  const existing = getBlockAt(dayIdx, hour)
  if (existing) {
    // 封鎖這個時段
    blockedSlots.value.push({ dayIdx, hour, weekOffset: currentWeekOffset.value })
    smartSchedule()
  }
}

function smartSchedule() {
  const { blocks, unplaced } = planCourses({
    courseIds: priorityOrderedCourses.value.map(c => c.id),
    isDone: learning.isLessonDone,
    availability: timeSlots.value,
    blocked: blockedSlots.value,
    startDate,
    now: openedAt
  })
  manualBlocks.value = blocks
  unplacedCount.value = unplaced
  currentWeekOffset.value = Math.min(currentWeekOffset.value, totalWeeks.value - 1)
}

/* 本週可用時段都已過去時，直接翻到第一個有課的週次 */
function showFirstWeek() {
  currentWeekOffset.value = manualBlocks.value[0]?.weekOffset ?? 0
}

function nextWeek() {
  if (currentWeekOffset.value < totalWeeks.value - 1) currentWeekOffset.value++
}

function prevWeek() {
  if (currentWeekOffset.value > 0) currentWeekOffset.value--
}

const step3VisibleHours = computed(() => {
  const allH = new Set()
  for (let d = 0; d < 7; d++) {
    for (const h of hours) {
      if (timeSlots.value[d][h]) allH.add(h)
    }
  }
  const sorted = [...allH].sort((a, b) => a - b)
  return sorted.length > 0 ? sorted : [19, 20, 21]
})

const allWeeksTotalHours = computed(() => manualBlocks.value.length)

/* ═══════════════════════════════════
   Navigation
   ═══════════════════════════════════ */
function goNext() {
  if (currentStep.value < 3) {
    currentStep.value++
    if (currentStep.value === 3) {
      blockedSlots.value = []
      initPriorities()
      smartSchedule()
      showFirstWeek()
    }
  }
}
function goPrev() {
  if (currentStep.value > 1) currentStep.value--
}
function finish() {
  const result = {
    startDate: toDateKey(startDate),
    weeklyHours: totalSelectedHours.value,
    courses: selectedCourses.value.map(c => ({ id: c.id, title: c.title })),
    blocks: manualBlocks.value,
    savedTimeSlots: timeSlots.value.map(d => ({ ...d })),
    savedSelectedCourseIds: selectedCourses.value.map(c => c.id),
    savedBlockedSlots: blockedSlots.value.map(s => ({ ...s })),
    savedCourseWeights: { ...courseWeights.value }
  }
  emit('completed', result)
}

if (props.preset) applyPreset(props.preset)
if (currentStep.value === 3) {
  initPriorities()
  smartSchedule()
  showFirstWeek()
}

function close() {
  emit('close')
}

const clock = (h) => `${String(h).padStart(2, '0')}:00`
const titles = ['你什麼時候有空？', '要排哪些課？', '確認課表']
const hints = ['選一個常用時段，或直接在格子上點選、拖曳。', '已先勾選正在上的課，可以自由增減。', '那天沒空？點那一格就會空下來，後面的章節自動往後排。']
const canGoOn = computed(() => (currentStep.value === 1 ? totalSelectedHours.value : selectedCourses.value.length) > 0)

const root = ref(null)
useDialog(root, close)
</script>

<template>
  <Teleport to="body">
    <div class="overlay z-50 max-md:!p-0" @mouseup="stopDrag" @click.self="close">
      <div ref="root" role="dialog" aria-modal="true" aria-label="安排課表"
        class="dialog flex max-h-[calc(100dvh-32px)] max-w-[860px] flex-col max-md:h-dvh max-md:max-h-none max-md:rounded-none">
        <header class="shrink-0 px-5 pb-4 pt-5 md:px-8 md:pt-7">
          <div class="flex items-start justify-between gap-4">
            <h2 class="text-h2">{{ titles[currentStep - 1] }}</h2>
            <button type="button" aria-label="關閉" class="icon-btn -mr-2 -mt-1" @click="close"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <p class="text-ink-2">{{ hints[currentStep - 1] }}</p>
          <StepLine class="mt-4 max-w-[240px]" :total="3" :current="currentStep - 1" />
        </header>

        <div class="flex-1 overflow-y-auto px-5 pb-6 md:px-8">
          <!-- 1. 時間 -->
          <template v-if="currentStep === 1">
            <div class="flex flex-wrap items-center gap-2">
              <button v-for="p in timePresets" :key="p.key" type="button" class="chip" :aria-pressed="activePreset === p.key" :title="p.note" @click="applyPreset(p.key)">{{ p.label }}</button>
              <button v-if="totalSelectedHours" type="button" class="link ml-1" @click="clearAll">清除</button>
            </div>
            <div class="mt-5 select-none" @mouseleave="stopDrag">
              <div class="week">
                <span></span>
                <span v-for="(day, di) in weekDays" :key="di" class="pb-2 text-center"><b>{{ day }}</b></span>
              </div>
              <div v-for="h in hours" :key="h" class="week">
                <span class="time">{{ clock(h) }}</span>
                <button v-for="(day, di) in weekDays" :key="di" type="button" class="cell" :class="timeSlots[di][h] && 'on'" :aria-pressed="timeSlots[di][h]" :aria-label="`週${day} ${clock(h)}`"
                  @mousedown.prevent="startDrag(di, h)" @mouseenter="enterSlot(di, h)" @click="$event.detail === 0 && toggleSlot(di, h)"></button>
              </div>
            </div>
          </template>

          <!-- 2. 課程 -->
          <template v-else-if="currentStep === 2">
            <p v-if="!courses.length" class="empty">目前沒有未完成的課程，先選一門課吧。</p>
            <div class="grid gap-2.5">
              <button v-for="course in courses" :key="course.id" type="button" class="choice" :aria-pressed="course.selected" @click="toggleCourseSelection(course.id)">
                <i class="text-lead" :class="course.selected ? 'fa-solid fa-square-check' : 'fa-regular fa-square'"></i>
                <StationCode :course-id="course.id" />
                <span class="min-w-0 flex-1 font-bold">{{ course.title }}</span>
                <span class="shrink-0 text-note text-ink-2">剩 {{ course.remainHours }} 小時</span>
              </button>
            </div>
          </template>

          <!-- 3. 確認 -->
          <template v-else>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" class="btn btn-ghost btn-sm" :disabled="currentWeekOffset === 0" @click="prevWeek">上週</button>
              <button type="button" class="btn btn-ghost btn-sm" :disabled="currentWeekOffset >= totalWeeks - 1" @click="nextWeek">下週</button>
              <p class="ml-1"><b>第 {{ currentWeekOffset + 1 }} 週，共 {{ totalWeeks }} 週</b><span class="ml-2 text-note text-ink-3">{{ weekRangeLabel }}</span></p>
            </div>
            <div class="mt-4">
              <div class="week">
                <span></span>
                <span v-for="(day, di) in weekDays" :key="di" class="pb-2 text-center leading-tight" :class="!dayHours[di] && 'text-ink-3'"><b>{{ day }}</b><span class="block text-note">{{ getWeekDateLabel(di) }}</span></span>
              </div>
              <div v-for="h in step3VisibleHours" :key="h" class="week">
                <span class="time">{{ clock(h) }}</span>
                <template v-for="(day, di) in weekDays" :key="di">
                  <button v-if="isBlocked(di, h)" type="button" class="cell tall off" :aria-label="`週${day} ${clock(h)} 沒空，點一下恢復`" @click="clickSlot(di, h)"><i class="fa-solid fa-xmark"></i></button>
                  <button v-else-if="getBlockAt(di, h)" type="button" class="cell tall text-white" :style="{ background: getStation(getBlockAt(di, h).courseId).color }" :title="`${getBlockAt(di, h).title} ${getBlockAt(di, h).section}`"
                    :aria-label="`週${day} ${clock(h)} ${getBlockAt(di, h).title}，點一下標成沒空`" @click="clickSlot(di, h)">{{ getStation(getBlockAt(di, h).courseId).code }}</button>
                  <span v-else class="cell tall"></span>
                </template>
              </div>
            </div>
            <p v-if="unplacedCount" role="status" class="mt-3 font-bold text-warn">還有 {{ unplacedCount }} 小時的章節排不進一年內，建議增加每週時段或減少課程。</p>

            <h3 class="mt-6 text-lead">{{ priorityOrderedCourses.length > 1 ? '先上哪一門' : '排入的課程' }}</h3>
            <ol class="mt-1 divide-y divide-line">
              <li v-for="(c, ci) in priorityOrderedCourses" :key="c.id" class="flex items-center gap-3 py-2">
                <StationCode :course-id="c.id" /><span class="min-w-0 flex-1">{{ c.title }}</span>
                <span v-if="priorityOrderedCourses.length > 1" class="flex shrink-0">
                  <button type="button" class="icon-btn !size-10 !text-ui disabled:opacity-30" :aria-label="`${c.title} 往前`" :disabled="ci === 0" @click="movePriority(c.id, -1)"><i class="fa-solid fa-arrow-up"></i></button>
                  <button type="button" class="icon-btn !size-10 !text-ui disabled:opacity-30" :aria-label="`${c.title} 往後`" :disabled="ci === priorityOrderedCourses.length - 1" @click="movePriority(c.id, 1)"><i class="fa-solid fa-arrow-down"></i></button>
                </span>
              </li>
            </ol>
          </template>
        </div>

        <footer class="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-5 py-3 md:px-8">
          <p role="status">
            <template v-if="currentStep === 1">每週 <b>{{ totalSelectedHours }}</b> 小時</template>
            <template v-else-if="currentStep === 2"><b>{{ selectedCourses.length }}</b> 門課，還要上 {{ totalRemainHours.toFixed(1) }} 小時</template>
            <template v-else>共 <b>{{ totalWeeks }}</b> 週，{{ allWeeksTotalHours }} 小時</template>
          </p>
          <div class="ml-auto flex gap-2">
            <button v-if="currentStep > 1" type="button" class="btn btn-ghost" @click="goPrev">上一步</button>
            <button v-if="currentStep < 3" type="button" class="btn" :disabled="!canGoOn" @click="goNext">下一步</button>
            <button v-else type="button" class="btn" @click="finish">儲存課表</button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.week { display: grid; grid-template-columns: 44px repeat(7, minmax(0, 1fr)); gap: 3px; margin-bottom: 3px; }
.time { padding-right: 6px; text-align: right; font-size: 13px; line-height: 27px; font-variant-numeric: tabular-nums; color: var(--color-ink-3); }
.cell { display: grid; height: 27px; place-items: center; overflow: hidden; border-radius: 6px; background: var(--color-paper); font: 700 13px/1 var(--font-title); transition: background-color .1s; }
button.cell:not(.on):not([style]):hover { background: var(--color-line); }
.cell.on { background: var(--color-ink); }
.cell.tall { height: 40px; }
.week:has(.tall) .time { line-height: 40px; }
.cell.off { background: #fff; box-shadow: inset 0 0 0 1px var(--color-line-2); color: var(--color-ink-3); }
</style>
