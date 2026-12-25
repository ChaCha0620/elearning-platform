<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import DayList from './DayList.vue'
import ScheduleCourseBlock from './ScheduleCourseBlock.vue'
import { useBlockDrag } from '../../composables/useBlockDrag.js'
import { HOURS, clock, isNight, rangeOf } from '../../utils/coursePlan.js'
import { checkMove, sameSlot } from '../../utils/planEdit.js'

const props = defineProps({
  /** 整份課表；還沒排過是 null */
  plan: { type: Object, default: null },
  /** 這一週的七天 [{ label, day, month, isToday }] */
  days: { type: Array, required: true },
  /** 這一週的方塊，附上 color 與 done */
  blocks: { type: Array, required: true },
  week: { type: Number, required: true },
  weeks: { type: Number, required: true },
  thisWeek: { type: Number, required: true }
})
/* move(block, target) 拖曳到新的時段；adjust(block) 打開調整視窗 */
const emit = defineEmits(['go', 'open', 'adjust', 'move'])

const legends = computed(() => [...new Map(props.blocks.map((b) => [b.courseId, b])).values()])
/* 手機：有課的日子，加上今天 */
const list = computed(() => props.days.map((d, i) => ({
  label: d.label, date: `${d.month}/${d.day}`, isToday: d.isToday,
  items: props.blocks.filter((b) => b.dayIdx === i).map((b) => ({ ...b, key: b.startHour }))
})).filter((d) => d.items.length || d.isToday))

/* ── 時間列：有課的時間與前後各一小時，其餘收成一條，點一下展開；凌晨接在早上前面時，先展開早上 ── */
const AXIS = 56
const GAP = 28
const row = computed(() => (props.plan?.span < 1 ? 92 : 72))
const open = ref({ night: false, day: false })
const partOf = (h) => (isNight(h) ? 'night' : 'day')
const expanded = computed(() => open.value.night || open.value.day)
const setOpen = (on) => { open.value = { night: on, day: on } }
const rows = computed(() => {
  const used = new Set((props.plan?.blocks || []).flatMap((b) => [Math.floor(b.startHour), Math.ceil(b.startHour + b.span) - 1]))
  const near = HOURS.filter((h) => (used.size ? open.value[partOf(h)] || used.has(h - 1) || used.has(h) || used.has(h + 1) : h >= 18))
  /* 只差一小時就不收了 */
  const shown = new Set(HOURS.filter((h) => near.includes(h) || (near.includes(h - 1) && near.includes(h + 1))))
  const list = []
  let top = 0
  for (const h of HOURS) {
    const last = list.at(-1)
    if (shown.has(h)) list.push({ hour: h, top, height: row.value })
    else if (!used.size) continue
    else if (last?.to === h) { last.to++; continue }
    else list.push({ from: h, to: h + 1, top, height: GAP })
    top += list.at(-1).height
  }
  return list
})
const topOf = (startHour) => {
  const r = rows.value.find((x) => x.hour === Math.floor(startHour))
  return r && r.top + (startHour % 1) * row.value
}
const boxOf = (b) => ({
  top: `${topOf(b.startHour) + 2}px`, height: `${b.span * row.value - 4}px`,
  left: `calc(${AXIS}px + ${b.dayIdx} * (100% - ${AXIS}px) / 7 + 2px)`, width: `calc((100% - ${AXIS}px) / 7 - 4px)`
})

/* 現在幾點：這一週有今天、那個時間也沒有收起來才畫線 */
const now = ref(new Date())
const ticking = setInterval(() => { now.value = new Date() }, 60000)
onBeforeUnmount(() => clearInterval(ticking))
const nowAt = computed(() => {
  const dayIdx = props.days.findIndex((d) => d.isToday)
  const top = topOf(now.value.getHours() + now.value.getMinutes() / 60)
  return dayIdx < 0 || top == null ? null : { top: `${top}px`, left: `calc(${AXIS}px + ${dayIdx} * (100% - ${AXIS}px) / 7)`, width: `calc((100% - ${AXIS}px) / 7)` }
})

/* ── 拖曳：游標壓在別堂課上就互換，否則對齊到最近的半小時 ── */
const scroller = ref(null)
const body = ref(null)
function locate(block, { x, y, grabY }) {
  const area = body.value.getBoundingClientRect()
  const dayIdx = Math.floor((x - area.left - AXIS) / ((area.width - AXIS) / 7))
  if (dayIdx < 0 || dayIdx > 6) return null
  const at = y - area.top
  const over = props.blocks.find((b) => b.dayIdx === dayIdx && !sameSlot(b, block) && at >= topOf(b.startHour) && at < topOf(b.startHour) + b.span * row.value)
  let startHour = over?.startHour
  if (!over) {
    const top = Math.max(0, at - grabY)
    const r = rows.value.find((x) => top >= x.top && top < x.top + x.height)
    if (r?.hour == null) return null
    startHour = r.hour + Math.round(((top - r.top) / r.height) * 2) / 2
    if (topOf(startHour) == null) return null
  }
  const target = { weekOffset: props.week, dayIdx, startHour }
  return { ...target, ...(sameSlot(target, block) ? { ok: true, same: true } : checkMove(props.plan, block, target)) }
}
const { drag, grab } = useBlockDrag({
  scroller, locate,
  onDrop: (block, target) => { if (target.ok && !target.same) emit('move', block, target) }
})
const isDragged = (b) => Boolean(drag.value) && sameSlot(b, drag.value.block)
const tone = computed(() => {
  const t = drag.value?.target
  return !t?.ok ? 'border-bad-line bg-bad-soft/80' : t.swap ? 'border-warn bg-warn-soft/85' : 'border-brand bg-brand-soft/85'
})
const hint = computed(() => {
  const { target: t, block } = drag.value
  if (t.same) return '放開就留在原位'
  if (!t.ok) return t.reason
  return t.swap ? `和「${t.swap.title}」互換` : `${props.days[t.dayIdx].label} ${rangeOf(t.startHour, block.span)}`
})
/* 說明貼在方塊下面；下面沒位置就改到上面 */
const hintAt = computed(() => {
  const { left, top, height } = drag.value.box
  const below = top + height + 8
  return { left: `clamp(8px, ${left}px, calc(100vw - 256px))`, top: `${below + 36 < window.innerHeight ? below : top - 40}px` }
})
</script>

<template>
  <section class="rounded-[28px] bg-white p-3 shadow-sm md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1 pt-1">
      <h2 class="flex items-center gap-2.5 text-[20px] text-ink">智慧排程行事曆<span class="rounded-full bg-brand-soft px-3 py-1.5 font-sans text-[13px] font-semibold leading-none text-brand-deep max-md:hidden">週視圖</span></h2>
      <ul class="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 max-md:hidden">
        <li v-for="b in legends" :key="b.courseId" class="flex items-center gap-1.5 text-[14px] text-body"><span class="size-2.5 rounded-full" :style="{ backgroundColor: b.color }"></span>{{ b.title }}</li>
      </ul>
      <div class="flex items-center gap-1 rounded-full bg-page p-1 max-md:w-full">
        <button type="button" class="nav" :disabled="week === 0" @click="$emit('go', week - 1)"><AppIcon name="caret-left" class="text-[13px]" />上週</button>
        <button type="button" class="nav on" title="回到本週" @click="$emit('go', thisWeek)">{{ week === thisWeek ? '本週' : `第 ${week + 1} 週` }}</button>
        <button type="button" class="nav" :disabled="week >= weeks - 1" @click="$emit('go', week + 1)">下週<AppIcon name="caret-right" class="text-[13px]" /></button>
      </div>
    </div>

    <div v-if="blocks.length" class="mt-5 px-1 pb-2 md:hidden">
      <DayList :days="list" action="點一下開始上課" adjustable @pick="$emit('open', $event)" @adjust="$emit('adjust', $event)" />
    </div>

    <div ref="scroller" class="relative mt-4 max-h-[680px] overflow-auto rounded-[18px]" :class="blocks.length && 'max-md:hidden'">
      <div class="md:min-w-[720px]" :class="!blocks.length && 'max-md:pointer-events-none'">
        <div class="sticky top-0 z-20 grid grid-cols-[44px_repeat(7,1fr)] bg-white pb-2 md:grid-cols-[56px_repeat(7,1fr)]">
          <span class="grid place-items-center">
            <button v-if="expanded || rows.some((r) => r.to)" type="button" :aria-pressed="expanded" :aria-label="expanded ? '只看有課的時間' : '顯示整天'" :title="expanded ? '只看有課的時間' : '顯示整天'"
              class="icon-btn max-md:hidden!" @click="setOpen(!expanded)"><AppIcon :name="expanded ? 'arrows-in-simple' : 'arrows-out-simple'" /></button>
          </span>
          <p v-for="d in days" :key="d.label" class="grid justify-items-center gap-1 pt-1.5">
            <span class="text-[13px]" :class="d.isToday ? 'font-semibold text-brand-deep' : 'text-mute'"><span class="max-md:hidden">週</span>{{ d.label.slice(1) }}</span>
            <span class="grid size-9 place-items-center rounded-full font-display text-[18px]" :class="d.isToday ? 'bg-brand text-white' : 'text-ink'" :aria-label="`${d.month} 月 ${d.day} 日`">{{ d.day }}</span>
          </p>
        </div>
        <div ref="body" class="relative">
          <template v-for="(r, i) in rows" :key="r.hour ?? `gap-${r.from}`">
            <div v-if="r.hour != null" class="grid grid-cols-[44px_repeat(7,1fr)] md:grid-cols-[56px_repeat(7,1fr)]" :style="{ height: r.height + 'px' }">
              <span class="-mt-2 pr-2 text-right text-[12px] tabular-nums text-mute md:pr-3" :class="!i && 'mt-0!'">{{ clock(r.hour) }}</span>
              <span v-for="d in days" :key="d.label" class="border-l border-t border-line/80" :class="d.isToday && 'bg-brand-soft/45'"></span>
            </div>
            <button v-else type="button" class="flex w-full items-center gap-2 border-t border-dashed border-line-strong bg-page pl-[66px] text-left text-[12px] text-mute transition-colors hover:bg-brand-soft hover:text-brand-deep max-md:pl-[52px]" :style="{ height: r.height + 'px' }" @click="open[partOf(r.to - 1)] = true"><AppIcon name="dots-three-vertical" />{{ clock(r.from) }}–{{ clock(r.to) }} 沒有排課</button>
          </template>

          <template v-if="drag">
            <span class="absolute rounded-[12px] border-2 border-dashed border-line-strong bg-page" :style="boxOf(drag.block)"></span>
            <span v-if="drag.target && !drag.target.same" class="absolute z-20 rounded-[12px] border-2 border-dashed" :class="tone" :style="boxOf({ ...drag.block, ...drag.target })"></span>
          </template>
          <ScheduleCourseBlock v-for="b in blocks" :key="`${b.dayIdx}-${b.startHour}`" :block="b" :day="days[b.dayIdx].label" :adjustable="!b.done" :dragging="isDragged(b)"
            :style="{ ...boxOf(b), ...(isDragged(b) && { transform: `translate(${drag.dx}px, ${drag.dy}px)` }) }"
            @grab="grab($event, b)" @open="$emit('open', b)" @adjust="$emit('adjust', b)" />
          <!-- 現在的時間 -->
          <span v-if="nowAt && blocks.length" class="pointer-events-none absolute z-[11] h-0.5 rounded-full bg-coral" :style="nowAt" aria-hidden="true"><span class="absolute -left-[5px] -top-1 size-2.5 rounded-full bg-coral ring-2 ring-white"></span></span>
          <slot></slot>
        </div>
      </div>
      <p v-if="drag?.target" class="pointer-events-none fixed z-50 max-w-[240px] rounded-full bg-ink px-3.5 py-2 text-[13px] font-medium leading-[18px] text-white shadow-lg" :style="hintAt">{{ hint }}</p>
    </div>
  </section>
</template>

<style scoped>
.nav { display: inline-flex; flex: 1; align-items: center; justify-content: center; gap: 4px; min-height: 38px; border-radius: 99px; padding: 0 14px; font-size: 14px; font-weight: 600; white-space: nowrap; color: var(--color-body); transition: background-color 0.15s, color 0.15s; }
.nav:hover:not(:disabled) { background: #fff; color: var(--color-ink); }
.nav:disabled { cursor: not-allowed; color: var(--color-faint); }
.nav.on { background: #fff; color: var(--color-ink); box-shadow: var(--shadow-sm); }
</style>
