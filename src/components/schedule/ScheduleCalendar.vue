<script setup>
import { computed, ref } from 'vue'
import DayList from './DayList.vue'
import ScheduleCourseBlock from './ScheduleCourseBlock.vue'
import { useBlockDrag } from '../../composables/useBlockDrag.js'
import { HOURS, clock, rangeOf } from '../../utils/coursePlan.js'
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

/* ── 時間列：有課的時間與前後各一小時，其餘收成一條，點一下展開整天 ── */
const AXIS = 56
const GAP = 28
const row = computed(() => (props.plan?.span < 1 ? 92 : 72))
const wholeDay = ref(false)
const rows = computed(() => {
  const used = new Set((props.plan?.blocks || []).flatMap((b) => [Math.floor(b.startHour), Math.ceil(b.startHour + b.span) - 1]))
  const near = HOURS.filter((h) => (used.size ? wholeDay.value || used.has(h - 1) || used.has(h) || used.has(h + 1) : h >= 18))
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
  return !t?.ok ? 'border-[#E5A0A0] bg-[#FEF2F2]/80' : t.swap ? 'border-[#B45309] bg-[#FFFBEC]/85' : 'border-[#3672B5] bg-[#EEF2F7]/85'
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
  <section>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="flex items-center gap-2.5 text-[16px] font-bold tracking-[-0.32px] text-[#111]">智慧排程行事曆<span class="rounded-full bg-[#EEF2F7] px-2.5 py-0.5 text-[12px] font-semibold tracking-normal text-[#1B3A5C] max-md:hidden">週視圖</span></h2>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ul class="flex flex-wrap items-center gap-x-3 gap-y-1 max-md:hidden">
          <li v-for="b in legends" :key="b.courseId" class="flex items-center gap-1.5 text-[12px] text-[#666]"><span class="size-[10px] rounded-[2px]" :style="{ backgroundColor: b.color }"></span>{{ b.title }}</li>
        </ul>
        <div class="flex items-center gap-1 [&>button]:min-h-9 [&>button]:rounded-lg [&>button]:px-3 [&>button]:text-[12px] [&>button]:transition-colors">
          <button type="button" class="border border-[#D9DDE4] text-[#444] hover:bg-white disabled:opacity-40" :disabled="week === 0" @click="$emit('go', week - 1)">‹ 上週</button>
          <button type="button" class="bg-[#1B3A5C] font-semibold text-white hover:bg-[#16324E]" title="回到本週" @click="$emit('go', thisWeek)">{{ week === thisWeek ? '本週' : `第 ${week + 1} 週` }}</button>
          <button type="button" class="border border-[#D9DDE4] text-[#444] hover:bg-white disabled:opacity-40" :disabled="week >= weeks - 1" @click="$emit('go', week + 1)">下週 ›</button>
        </div>
      </div>
    </div>

    <div v-if="blocks.length" class="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 md:hidden">
      <DayList :days="list" action="點一下開始上課" adjustable @pick="$emit('open', $event)" @adjust="$emit('adjust', $event)" />
    </div>

    <div ref="scroller" class="relative mt-4 max-h-[660px] overflow-auto rounded-2xl border border-[#E5E7EB] bg-white" :class="blocks.length && 'max-md:hidden'">
      <div class="md:min-w-[720px]" :class="!blocks.length && 'max-md:pointer-events-none'">
        <div class="sticky top-0 z-20 grid grid-cols-[44px_repeat(7,1fr)] border-b border-[#E5E7EB] bg-white md:grid-cols-[56px_repeat(7,1fr)]">
          <span class="grid place-items-center border-r border-[#E5E7EB]">
            <button v-if="wholeDay || rows.some((r) => r.from)" type="button" :aria-pressed="wholeDay" :aria-label="wholeDay ? '只看有課的時間' : '顯示整天'" :title="wholeDay ? '只看有課的時間' : '顯示整天'"
              class="grid size-9 place-items-center rounded-lg text-[12px] text-[#666] transition-colors hover:bg-[#EEF2F7] hover:text-[#1B3A5C] max-md:hidden" @click="wholeDay = !wholeDay"><i class="fa-solid" :class="wholeDay ? 'fa-compress' : 'fa-expand'"></i></button>
          </span>
          <p v-for="d in days" :key="d.label" class="border-r border-[#E5E7EB] py-3 last:border-r-0 max-md:text-center md:px-3 md:pt-3.5" :class="d.isToday && 'bg-[#EEF2F7]'">
            <span class="block text-[12px] font-semibold" :class="d.isToday ? 'text-[#1B3A5C]' : 'text-[#666]'"><span class="max-md:hidden">週</span>{{ d.label.slice(1) }}</span>
            <span class="text-[16px] font-extrabold tracking-[-0.54px] md:text-[18px]" :class="d.isToday ? 'text-[#1B3A5C]' : 'text-[#111]'">{{ d.day }}<span class="text-[12px] font-normal text-[#6E6E6E] max-md:hidden">/{{ d.month }}</span></span>
          </p>
        </div>
        <div ref="body" class="relative">
          <template v-for="(r, i) in rows" :key="r.hour ?? `gap-${r.from}`">
            <div v-if="r.hour != null" class="grid grid-cols-[44px_repeat(7,1fr)] md:grid-cols-[56px_repeat(7,1fr)]" :class="i && 'border-t border-[#F0F2F5]'" :style="{ height: r.height + 'px' }">
              <span class="border-r border-[#E5E7EB] pr-1.5 pt-2 text-right text-[11px] text-[#6E6E6E] md:pr-2.5">{{ clock(r.hour) }}</span>
              <span v-for="d in days" :key="d.label" class="border-r border-[#F0F2F5] last:border-r-0" :class="d.isToday && 'bg-[#EEF2F7]/40'"></span>
            </div>
            <button v-else type="button" class="flex w-full items-center gap-2 border-t border-dashed border-[#D9DDE4] bg-[#FAFBFC] pl-[66px] text-left text-[11px] text-[#666] transition-colors hover:bg-[#EEF2F7] hover:text-[#1B3A5C] max-md:pl-[52px]" :style="{ height: r.height + 'px' }" @click="wholeDay = true"><i class="fa-solid fa-ellipsis-vertical text-[10px]"></i>{{ clock(r.from) }}–{{ clock(r.to) }} 沒有排課</button>
          </template>

          <template v-if="drag">
            <span class="absolute rounded-lg border-2 border-dashed border-[#C5CDD6]" :style="boxOf(drag.block)"></span>
            <span v-if="drag.target && !drag.target.same" class="absolute z-20 rounded-lg border-2 border-dashed" :class="tone" :style="boxOf({ ...drag.block, ...drag.target })"></span>
          </template>
          <ScheduleCourseBlock v-for="b in blocks" :key="`${b.dayIdx}-${b.startHour}`" :block="b" :day="days[b.dayIdx].label" :adjustable="!b.done" :dragging="isDragged(b)"
            :style="{ ...boxOf(b), ...(isDragged(b) && { transform: `translate(${drag.dx}px, ${drag.dy}px)` }) }"
            @grab="grab($event, b)" @open="$emit('open', b)" @adjust="$emit('adjust', b)" />
          <slot></slot>
        </div>
      </div>
      <p v-if="drag?.target" class="pointer-events-none fixed z-50 max-w-[240px] rounded-lg bg-[#111] px-2.5 py-1.5 text-[12px] font-medium text-white shadow-lg" :style="hintAt">{{ hint }}</p>
    </div>
  </section>
</template>
