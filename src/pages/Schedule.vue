<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CatArt from '../components/common/CatArt.vue'
import ConfirmDialog from '../components/common/ConfirmDialog.vue'
import ModalHost from '../components/common/ModalHost.vue'
import BlockDialog from '../components/schedule/BlockDialog.vue'
import NextStepBar from '../components/schedule/NextStepBar.vue'
import ScheduleCalendar from '../components/schedule/ScheduleCalendar.vue'
import ScheduleHero from '../components/schedule/ScheduleHero.vue'
import SchedulePlanDialog from '../components/schedule/SchedulePlanDialog.vue'
import StarterSteps from '../components/schedule/StarterSteps.vue'
import { useToast } from '../composables/useToast.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { useScheduleStore } from '../stores/schedule.js'
import { blockLesson, blockStart, finishOf, getAhead, getMissed, toICS } from '../utils/agenda.js'
import { WEEKDAYS, clock, replan } from '../utils/coursePlan.js'
import { restoreFocus } from '../utils/focus.js'
import { downloadFile, keepUnits } from '../utils/format.js'
import { scrollWay } from '../utils/motion.js'
import { checkMove, moveBlock, postponeBlock, sameSlot, slotId } from '../utils/planEdit.js'
import { addDays, isoWeek, mondayOf, parseDateKey, toDateKey, weeksBetween } from '../utils/week.js'

/* 登入後的第一頁：這週有哪些課、下一步是什麼，並可以直接微調時段 */
const route = useRoute()
const router = useRouter()
const learning = useLearningStore()
const profile = useProfileStore()
const schedule = useScheduleStore()
const { toast, dismissGroup } = useToast()

const now = new Date()
const plan = computed(() => schedule.plan)
const isDone = (id, no) => learning.isLessonDone(id, no)
const unfinished = computed(() => learning.enrolledCourses.filter((c) => c.status !== 'completed'))
/* 課表裡還沒上完的課有幾門 */
const planned = computed(() => unfinished.value.filter((c) => plan.value?.savedSelectedCourseIds.includes(c.id)).length)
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
  ...b, color: plan.value.courses.find((c) => c.id === b.courseId)?.color, done: b.lessonNos.every((no) => isDone(b.courseId, no))
})))

/* ── 標題區 ── */
const weekLabel = computed(() => { const { year, week: n } = isoWeek(now); return `${year} 年 第 ${n} 週` })
const description = computed(() => {
  if (!plan.value) return unfinished.value.length ? '選好每週有空的時段，系統會把章節排進去。' : '先選一門想學的課，再把它排進每週的時間裡。'
  const titles = [...new Set(blocksOf(thisWeek.value).map((b) => b.title))]
  if (!titles.length) return '這週沒有排課。'
  return `本週目標：${titles.slice(0, 2).join(' + ')}${titles.length > 2 ? ` 等 ${titles.length} 門課` : ''}`
})
const stats = computed(() => [
  {
    label: '本週學習', value: Math.round(learning.hoursThisWeek * 10) / 10, unit: '小時',
    note: `目標 ${profile.weeklyGoal} 小時`, percent: Math.round((learning.hoursThisWeek / profile.weeklyGoal) * 100)
  },
  { label: '完成單元', value: learning.completedThisMonth, unit: '', note: '本月累計', icon: 'check-circle-duotone', tone: 'text-ok' },
  { label: '連續學習', value: learning.currentStreak, unit: '天', note: `最長 ${learning.longestStreak} 天`, icon: 'fire-duotone', tone: 'text-coral' }
])
const action = computed(() => (!unfinished.value.length ? '' : plan.value ? '編輯安排學習時間' : '開始安排學習時間'))

/* ── 排課視窗 ── */
const dialog = ref(null)
function openDialog(preselect = []) {
  dismissGroup('schedule')
  if (unfinished.value.length) dialog.value = { preselect }
  else router.push({ name: 'search' })
}
function closeDialog(draft) {
  const { preselect } = dialog.value
  dialog.value = null
  if (draft) toast('剛才的安排還沒儲存', { type: 'info', group: 'schedule', duration: 10_000, action: '接著排', onAction: () => { dialog.value = { preselect, draft } } })
}
function save(result) {
  dialog.value = null
  schedule.savePlan(result)
  profile.setWeeklyHours(result.weeklyHours)
  week.value = result.blocks.find((b) => blockStart(result, b) > now)?.weekOffset ?? 0
  window.scrollTo({ top: 0, behavior: scrollWay() })
  toast('課表已儲存，每週照著上就好', { group: 'schedule' })
}
/* 結帳後過來：直接打開視窗並勾好剛買的課 */
onMounted(() => {
  if (!route.query.plan) return
  openDialog(String(route.query.plan).split(',').map(Number).filter((id) => learning.isOwned(id)))
  router.replace({ query: {} })
})

/* ── 微調：拖曳、換時段、順延都會立刻儲存，也都能復原 ── */
const editing = ref(null)
function edit(block) {
  dismissGroup('schedule')
  editing.value = block
}
const dayLabel = (d) => `${d.getMonth() + 1}/${d.getDate()}（${WEEKDAYS[(d.getDay() + 6) % 7]}）`
/* 方塊換了位置，焦點跟過去：看得到移到哪裡，鍵盤使用者也能接著調整 */
async function follow(slot) {
  await nextTick()
  const button = [...document.querySelectorAll(`[data-slot="${slotId(slot)}"]`)].find((el) => el.offsetParent)
  button?.focus({ preventScroll: true })
  button?.scrollIntoView({ block: 'nearest', behavior: scrollWay() })
}
function apply(next, message, block) {
  const previous = plan.value
  editing.value = null
  schedule.savePlan(next)
  toast(message, { group: 'schedule', action: '復原', onAction: () => undo(previous, block) })
}
function undo(previous, block) {
  /* 重新排過或清除的課表，第一週不一樣，翻回今天所在的那一週 */
  const sameWeeks = plan.value?.startDate === previous.startDate
  schedule.savePlan(previous)
  if (!sameWeeks) week.value = thisWeek.value
  if (block) follow(block)
}
function move(block, to) {
  const { swap } = checkMove(plan.value, block, to)
  const at = swap || to
  const next = moveBlock(plan.value, block, to, { isDone })
  const reordered = next.blocks.find((b) => sameSlot(b, at)).lessonNos[0] !== block.lessonNos[0]
  apply(next, `${swap ? `已和「${swap.title}」互換` : `已改到 ${dayLabel(blockStart(next, at))}${clock(at.startHour)}`}${reordered ? '，章節仍照順序上' : ''}`, block)
  week.value = at.weekOffset
  follow(at)
}
function postpone(block) {
  const next = postponeBlock(plan.value, block, { isDone })
  apply(next, '這一格空下來了，後面的章節往後順延', block)
  follow(next.blocks.find((b) => b.courseId === block.courseId && b.lessonNos.includes(block.lessonNos[0])))
}
/* 落後或超前時，從現在重新排一次 */
const missed = computed(() => getMissed(plan.value, learning, now).length)
const ahead = computed(() => (missed.value ? 0 : getAhead(plan.value, learning, now).length))
function rearrange(message) {
  apply(replan(plan.value, { isDone }), message)
  week.value = 0
  window.scrollTo({ top: 0, behavior: scrollWay() })
  nextTick(restoreFocus)
}

/* 離現在最近、會先上完的那門課，比一個很遠的總日期更有感 */
const milestones = computed(() => (missed.value ? [] : plan.value?.courses || [])
  .map((c) => ({ ...c, at: finishOf(plan.value, c.id, learning, now) })).filter((c) => c.at).sort((a, b) => a.at - b.at))

/* 點課表方塊直接上那一格的課 */
const openBlock = (b) => router.push({ name: 'coursePlayer', params: { id: b.courseId }, query: { lesson: blockLesson(b, learning) } })

/* 上完的時段不用再提醒一次 */
function exportICS() {
  const left = plan.value.blocks.filter((b) => !b.lessonNos.every((no) => isDone(b.courseId, no)))
  downloadFile('學易點課表.ics', toICS({ ...plan.value, blocks: left }), 'text/calendar;charset=utf-8')
  toast('已下載行事曆檔，可匯入 Google 日曆或 Apple 行事曆', { group: 'schedule' })
}
const clearing = ref(false)
function clearPlan() {
  clearing.value = false
  apply(null, '課表已清除')
  week.value = 0
}
</script>

<template>
  <div class="grid grid-cols-1 gap-6">
    <ScheduleHero :week-label="weekLabel" :description="description" :stats="stats" :has-schedule="!!plan" :action="action" @plan="openDialog()" />

    <NextStepBar v-if="learning.enrolledIds.length" />

    <div v-if="missed" role="status" class="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] bg-bad-soft px-5 py-4">
      <AppIcon name="clock-counter-clockwise" class="text-[24px] text-bad max-sm:!hidden" />
      <p class="min-w-0 flex-1 basis-[240px] text-[15px] leading-[1.6] text-ink"><b class="font-semibold text-bad">有 {{ missed }} 個時段過了還沒上完。</b>沒關係，從現在重新安排剩下的章節就好。</p>
      <div class="flex shrink-0 items-center gap-2.5">
        <button type="button" class="btn btn-red btn-sm" @click="rearrange('已從現在重新安排剩下的章節')">從現在重新排</button>
        <button type="button" class="btn btn-light btn-sm" @click="openDialog()">自己調整</button>
      </div>
    </div>
    <div v-else-if="plan && !profile.tips.includes('drag')" class="flex items-center gap-3.5 rounded-[22px] bg-warn-soft py-2.5 pl-5 pr-2.5">
      <AppIcon name="hand-pointing-duotone" class="text-[26px] text-warn max-sm:!hidden" />
      <p class="flex-1 text-[15px] leading-[1.6] text-ink">
        <span class="max-md:hidden [@media(hover:none)]:hidden"><b class="font-semibold text-warn">拖曳提示：</b>直接在行事曆上拖曳方塊就能微調時間，系統會自動儲存；點一下方塊可以直接上那一格的課。</span>
        <span class="md:[@media(hover:hover)]:hidden"><b class="font-semibold text-warn">提示：</b>點一下方塊直接上課；按右邊的「⋯」可以換時段，或這次沒空先順延。</span>
      </p>
      <button type="button" class="min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold text-warn transition-colors hover:bg-white/70" @click="profile.tips.push('drag')">知道了</button>
    </div>

    <ScheduleCalendar :plan="plan" :days="days" :blocks="blocks" :week="week" :weeks="weeks" :this-week="thisWeek" @go="week = $event" @open="openBlock" @adjust="edit" @move="move">
      <div v-if="!blocks.length" class="absolute inset-0 grid place-items-center p-2 sm:p-3">
        <div v-if="plan" class="w-full max-w-[320px] rounded-[24px] bg-white px-6 pb-7 pt-2 text-center shadow-lg">
          <CatArt pose="flat" class="mx-auto -mt-[92px] mb-3 w-[210px]" />
          <p class="font-display text-[19px] text-ink">這一週沒有排課</p>
          <button v-if="week !== plan.blocks[0]?.weekOffset && plan.blocks.length" type="button" class="btn btn-ghost pointer-events-auto mt-4" @click="week = plan.blocks.find((b) => b.weekOffset > week)?.weekOffset ?? plan.blocks.at(-1).weekOffset">看最近有課的一週</button>
        </div>
        <StarterSteps v-else class="pointer-events-auto" @plan="openDialog()" />
      </div>
    </ScheduleCalendar>

    <div v-if="plan" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-[24px] bg-ok-soft p-5 md:px-7">
      <div class="flex min-w-0 items-start gap-3.5">
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-ok text-[18px] text-white"><AppIcon name="check" /></span>
        <div class="text-[15px] leading-[1.65] text-body">
          <p class="font-display text-[17px] text-ink">{{ planned ? keepUnits(`學習計畫：每週 ${plan.weeklyHours} 小時、${planned} 門課程`) : '這份課表的課都上完了' }}</p>
          <p v-if="milestones.length">{{ dayLabel(milestones[0].at) }}上完「{{ milestones[0].title }}」<template v-if="milestones.length > 1">，{{ dayLabel(milestones.at(-1).at) }}全部上完</template></p>
          <p v-if="ahead">之後有 {{ ahead }} 個時段已經提前上完了。<button type="button" class="-my-2 py-2 font-semibold text-ok underline underline-offset-4" @click="rearrange('後面的課已經往前移')">把後面的課往前移</button></p>
          <p v-if="unplanned.length">還有 {{ unplanned.length }} 門已購課程沒排進來。<button type="button" class="-my-2 py-2 font-semibold text-ok underline underline-offset-4" @click="openDialog(unplanned.map((c) => c.id))">一起排進課表</button></p>
        </div>
      </div>
      <div class="flex gap-2.5 max-sm:w-full max-sm:*:flex-1 max-sm:*:px-3!">
        <button v-if="planned" type="button" class="btn btn-light" @click="exportICS"><AppIcon name="calendar-plus" />匯出行事曆</button>
        <button type="button" class="btn btn-light [--label:var(--color-bad)]" @click="clearing = true">清除課表</button>
      </div>
    </div>

    <ModalHost><BlockDialog v-if="editing" :plan="plan" :block="editing" @close="editing = null" @move="move(editing, $event)" @postpone="postpone(editing)" @open="openBlock(editing)" /></ModalHost>
    <ModalHost><SchedulePlanDialog v-if="dialog" :plan="plan" :preselect="dialog.preselect" :draft="dialog.draft" @close="closeDialog" @save="save" /></ModalHost>
    <ModalHost><ConfirmDialog v-if="clearing" title="清除整份課表？" body="學習進度不會受影響，之後可以重新安排。" action="清除課表" @confirm="clearPlan" @cancel="clearing = false" /></ModalHost>
  </div>
</template>
