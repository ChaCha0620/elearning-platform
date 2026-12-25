<script setup>
import { computed, watch } from 'vue'
import DayList from './DayList.vue'
import { HOURS, WEEKDAYS, clock, rangeOf } from '../../utils/coursePlan.js'
import { addDays } from '../../utils/week.js'

const props = defineProps({
  /** 要排的課程，依優先順序 */
  courses: { type: Array, required: true },
  slots: { type: Array, required: true },
  /** 每次上多久（小時） */
  span: { type: Number, required: true },
  blocked: { type: Array, required: true },
  blocks: { type: Array, required: true },
  unplaced: { type: Number, default: 0 },
  startDate: { type: Date, required: true }
})
const emit = defineEmits(['toggle-block', 'move'])
const week = defineModel('week', { type: Number, required: true })

const weeks = computed(() => (props.blocks.at(-1)?.weekOffset ?? 0) + 1)
watch(weeks, (n) => { week.value = Math.min(week.value, n - 1) })

const colorOf = computed(() => Object.fromEntries(props.courses.map((c) => [c.id, c.color])))
const short = (d) => `${d.getMonth() + 1}/${d.getDate()}`
const dates = computed(() => WEEKDAYS.map((_, d) => short(addDays(props.startDate, week.value * 7 + d))))
const lastDay = (list) => { const b = list.at(-1); return b && short(addDays(props.startDate, b.weekOffset * 7 + b.dayIdx)) }

/* 這一週排好的課與封鎖的時段 */
const thisWeek = computed(() => [
  ...props.blocks.map((b) => ({ ...b, color: colorOf.value[b.courseId] })),
  ...props.blocked.map((s) => ({ ...s, blocked: true, span: props.span, timeRange: rangeOf(s.startHour, props.span) }))
].filter((b) => b.weekOffset === week.value))
const hours = computed(() => HOURS.filter((h) => props.slots.some((day) => day[h]) || [...props.blocks, ...props.blocked].some((b) => b.startHour < h + 1 && b.startHour + props.span > h)))
const cell = (d, h) => thisWeek.value.filter((b) => b.dayIdx === d && Math.floor(b.startHour) === h)
/* 一格的高度；30 分鐘的方塊也要放得下一行字 */
const row = computed(() => (props.span < 1 ? 56 : 48))
const boxOf = (b) => ({ top: `${(b.startHour % 1) * row.value + 2}px`, height: `${b.span * row.value - 4}px` })

const hoursIn = (list) => list.filter((b) => b.weekOffset === week.value).length * props.span
const mine = (id) => props.blocks.filter((b) => b.courseId === id)

const pick = ({ dayIdx, startHour }) => emit('toggle-block', { dayIdx, startHour, weekOffset: week.value })
const days = computed(() => WEEKDAYS.map((day, d) => ({
  label: `週${day}`, date: dates.value[d],
  items: thisWeek.value.filter((b) => b.dayIdx === d).sort((a, b) => a.startHour - b.startHour).map((b) => ({ ...b, key: b.startHour }))
})).filter((d) => d.items.length))
</script>

<template>
  <div class="flex flex-1 flex-col overflow-y-auto border-t border-line md:flex-row md:overflow-hidden">
    <div class="px-4 py-4 md:min-w-0 md:flex-1 md:overflow-y-auto md:px-6">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-2 text-[14px]">
        <button type="button" class="icon-btn bg-page disabled:opacity-40" aria-label="上週" :disabled="week === 0" @click="week--"><AppIcon name="caret-left" /></button>
        <p class="min-w-[128px] text-center" aria-live="polite"><b class="block font-display text-[16px] font-normal leading-[1.3] text-ink">第 {{ week + 1 }} 週</b><span class="text-[13px] text-mute">{{ dates[0] }} – {{ dates[6] }}</span></p>
        <button type="button" class="icon-btn bg-page disabled:opacity-40" aria-label="下週" :disabled="week >= weeks - 1" @click="week++"><AppIcon name="caret-right" /></button>
        <span class="ml-auto text-mute">共 {{ weeks }} 週</span>
      </div>

      <DayList class="mt-4 md:hidden" :days="days" action="點一下封鎖這個時段" @pick="pick" />

      <div class="mt-3 max-md:hidden">
        <div class="flex">
          <span class="w-[50px] shrink-0"></span>
          <p v-for="(day, d) in WEEKDAYS" :key="d" class="flex flex-1 flex-col items-center py-1.5 font-display text-[15px]" :class="hours.some((h) => slots[d][h]) ? 'text-ink' : 'text-mute'">{{ day }}<span class="font-sans text-[12px] text-mute">{{ dates[d] }}</span></p>
        </div>
        <div v-for="h in hours" :key="h" class="flex" :style="{ height: row + 'px' }">
          <span class="w-[50px] shrink-0 pr-2.5 text-right text-[12px] tabular-nums text-mute">{{ clock(h) }}</span>
          <div v-for="(day, d) in WEEKDAYS" :key="d" class="relative min-w-0 flex-1 border-l border-t border-line" :class="!slots[d][h] && 'bg-page'">
            <template v-for="b in cell(d, h)" :key="b.startHour">
              <button v-if="b.blocked" type="button" :aria-label="`週${day} ${clock(b.startHour)} 已封鎖，點一下恢復`" class="absolute inset-x-0.5 z-[1] grid place-items-center rounded-[10px] border-2 border-dashed border-bad-line bg-bad-soft text-[17px] text-bad" :style="boxOf(b)" @click="pick(b)"><AppIcon name="prohibit" /></button>
              <button v-else type="button" :title="`${b.title}：${b.chapter}`" class="absolute inset-x-0.5 z-[1] flex flex-col overflow-hidden rounded-[10px] px-2 pt-1 text-left text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] transition-transform hover:-translate-y-0.5"
                :style="{ backgroundColor: b.color, ...boxOf(b) }" @click="pick(b)">
                <span class="block w-full truncate text-[12px] font-semibold leading-[16px]">{{ b.title }}</span>
                <span v-if="b.span >= 1" class="block w-full truncate text-[12px] leading-[16px]">{{ b.section }}</span>
                <span class="sr-only">，週{{ day }} {{ clock(b.startHour) }}，點一下封鎖這個時段</span>
              </button>
            </template>
          </div>
        </div>
      </div>
      <p v-if="unplaced" class="mt-4 flex items-start gap-2 rounded-[16px] bg-warn-soft px-4 py-3 text-[14px] leading-[1.6] text-warn"><AppIcon name="warning-fill" class="mt-0.5 text-[18px]" />還有 {{ unplaced * span }} 小時的章節排不進一年內，建議增加每週時段或減少課程</p>
      <div class="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-mute max-md:hidden">
        <span class="flex items-center gap-1.5"><span class="size-3 rounded-[4px] border border-line-strong bg-page"></span>不可用</span>
        <span class="flex items-center gap-1.5"><AppIcon name="prohibit" class="text-[15px] text-bad" />已封鎖，再點一下取消</span>
      </div>
    </div>

    <aside class="bg-page px-4 py-5 md:w-[300px] md:shrink-0 md:overflow-y-auto md:px-5">
      <h3 class="text-[15px] text-ink">排課優先順序</h3>
      <TransitionGroup tag="ol" move-class="transition-transform duration-300" class="mt-2.5 grid gap-2">
        <li v-for="(c, i) in courses" :key="c.id" class="flex items-center gap-3 rounded-[18px] bg-white py-2 pl-3 pr-1.5 shadow-sm">
          <span class="grid size-7 shrink-0 place-items-center rounded-full font-display text-[14px] text-white" :style="{ backgroundColor: c.color }">{{ i + 1 }}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-[14px] font-semibold leading-[1.4] text-ink">{{ c.title }}</span>
            <span class="block text-[13px] leading-[1.5] text-mute">這週 {{ hoursIn(mine(c.id)) }} 小時<template v-if="!unplaced && mine(c.id).length">・{{ lastDay(mine(c.id)) }} 上完</template></span>
          </span>
          <span v-if="courses.length > 1" class="flex shrink-0 flex-col text-[13px]">
            <button type="button" :aria-label="`「${c.title}」往前排`" class="grid h-6 w-9 place-items-center rounded-full text-body transition-colors enabled:hover:bg-sunken enabled:hover:text-ink disabled:opacity-25" :disabled="i === 0" @click="emit('move', c.id, -1)"><AppIcon name="caret-up" /></button>
            <button type="button" :aria-label="`「${c.title}」往後排`" class="grid h-6 w-9 place-items-center rounded-full text-body transition-colors enabled:hover:bg-sunken enabled:hover:text-ink disabled:opacity-25" :disabled="i === courses.length - 1" @click="emit('move', c.id, 1)"><AppIcon name="caret-down" /></button>
          </span>
        </li>
      </TransitionGroup>
      <p v-if="courses.length > 1" class="mt-2.5 text-[13px] leading-[1.6] text-mute">上到一半的排最前面，其餘由基礎、進階到實戰；想先上哪一門，用箭頭調整</p>

      <h3 class="mt-6 text-[15px] text-ink">排課摘要</h3>
      <div class="mt-2.5 rounded-[18px] bg-white p-4 shadow-sm">
        <p class="text-[14px] text-mute">第 {{ week + 1 }} 週</p>
        <p class="mt-1 font-display text-[34px] leading-none text-ink">{{ hoursIn(blocks) }}<span class="ml-1.5 text-[15px]">小時</span></p>
        <p v-if="blocks.length && !unplaced" class="mt-2.5 text-[14px] leading-[1.6] text-body">照這個步調，<b class="font-semibold text-ok">{{ lastDay(blocks) }} 全部上完</b></p>
      </div>
    </aside>
  </div>
</template>
