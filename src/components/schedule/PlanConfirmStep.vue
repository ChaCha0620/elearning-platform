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
  <div class="flex flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
    <div class="px-4 py-4 md:min-w-0 md:flex-1 md:overflow-y-auto md:px-6">
      <div class="flex flex-wrap items-center gap-x-1 gap-y-2">
        <button type="button" class="min-h-9 rounded-lg px-2.5 text-[12px] font-bold text-[#555] transition-colors hover:bg-[#F0F2F5] disabled:opacity-30" :disabled="week === 0" @click="week--">‹ 上週</button>
        <span class="text-[13px] font-bold text-[#1B3A5C]" aria-live="polite">第 {{ week + 1 }} 週</span>
        <button type="button" class="min-h-9 rounded-lg px-2.5 text-[12px] font-bold text-[#555] transition-colors hover:bg-[#F0F2F5] disabled:opacity-30" :disabled="week >= weeks - 1" @click="week++">下週 ›</button>
        <span class="ml-2 text-[12px] text-[#666]">{{ dates[0] }} – {{ dates[6] }}</span>
        <span class="ml-auto text-[12px] text-[#666]">共 {{ weeks }} 週</span>
      </div>

      <DayList class="mt-3 md:hidden" :days="days" action="點一下封鎖這個時段" @pick="pick" />

      <div class="mt-3 overflow-hidden rounded-xl border border-[#E5E7EB] max-md:hidden">
        <div class="flex bg-[#F9FAFB]">
          <span class="w-[50px] shrink-0 border-b border-[#E5E7EB]"></span>
          <p v-for="(day, d) in WEEKDAYS" :key="d" class="flex flex-1 flex-col items-center gap-0.5 border-b border-l border-[#E5E7EB] py-2 text-[12px] font-bold" :class="hours.some((h) => slots[d][h]) ? 'text-[#1B3A5C]' : 'text-[#6E6E6E]'">{{ day }}<span class="text-[11px] font-normal text-[#6E6E6E]">{{ dates[d] }}</span></p>
        </div>
        <div v-for="h in hours" :key="h" class="flex" :style="{ height: row + 'px' }">
          <span class="w-[50px] shrink-0 border-b border-[#F0F2F5] bg-[#FAFBFC] pr-2 pt-1.5 text-right text-[11px] text-[#6E6E6E]">{{ clock(h) }}</span>
          <div v-for="(day, d) in WEEKDAYS" :key="d" class="relative min-w-0 flex-1 border-b border-l border-[#E5E7EB]" :class="slots[d][h] ? 'bg-white' : 'bg-[#F3F5F8]'">
            <template v-for="b in cell(d, h)" :key="b.startHour">
              <button v-if="b.blocked" type="button" :aria-label="`週${day} ${clock(b.startHour)} 已封鎖，點一下恢復`" class="absolute inset-x-0.5 z-[1] grid place-items-center rounded-lg border-2 border-dashed border-[#E5A0A0] bg-[#FEF2F2] text-[14px] font-bold leading-none text-[#B94A4A]" :style="boxOf(b)" @click="pick(b)">✕</button>
              <button v-else type="button" :title="`${b.title}：${b.chapter}`" class="absolute inset-x-0.5 z-[1] overflow-hidden rounded-lg px-1.5 text-left text-white shadow-sm transition-all hover:brightness-110 hover:shadow-md"
                :style="{ backgroundColor: b.color, ...boxOf(b) }" @click="pick(b)">
                <span class="block truncate text-[11px] font-bold leading-[15px]">{{ b.title }}</span>
                <span v-if="b.span >= 1" class="block truncate text-[11px] leading-[15px] text-white/85">{{ b.section }}</span>
                <span class="sr-only">，週{{ day }} {{ clock(b.startHour) }}，點一下封鎖這個時段</span>
              </button>
            </template>
          </div>
        </div>
      </div>
      <p v-if="unplaced" class="mt-3 text-[13px] font-semibold text-[#B45309]">還有 {{ unplaced * span }} 小時的章節排不進一年內，建議增加每週時段或減少課程</p>
      <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#666] max-md:hidden">
        <span class="flex items-center gap-1.5"><span class="size-[10px] rounded-sm border border-[#D9DDE4] bg-[#F3F5F8]"></span>不可用</span>
        <span class="flex items-center gap-1.5"><span class="size-[10px] rounded-sm border-2 border-dashed border-[#E5A0A0] bg-[#FEF2F2]"></span>已封鎖，點 ✕ 可取消</span>
      </div>
    </div>

    <aside class="border-[#E5E7EB] bg-[#FAFBFC] px-4 py-4 max-md:border-t md:w-[260px] md:shrink-0 md:overflow-y-auto md:border-l md:px-5">
      <h3 class="text-[12px] font-bold text-[#666]">排課優先順序</h3>
      <TransitionGroup tag="ol" move-class="transition-transform duration-300" class="mt-2 space-y-1.5">
        <li v-for="(c, i) in courses" :key="c.id" class="flex items-center gap-2.5 rounded-xl border bg-white py-1.5 pl-3 pr-1" :style="{ borderColor: c.color }">
          <span class="grid size-[22px] shrink-0 place-items-center rounded-full text-[11px] font-extrabold text-white" :style="{ backgroundColor: c.color }">{{ i + 1 }}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-[12px] font-bold leading-[16px] text-[#111]">{{ c.title }}</span>
            <span class="block text-[11px] text-[#666]">這週 {{ hoursIn(mine(c.id)) }} 小時<template v-if="!unplaced && mine(c.id).length"> · {{ lastDay(mine(c.id)) }} 上完</template></span>
          </span>
          <span v-if="courses.length > 1" class="flex shrink-0 flex-col">
            <button type="button" :aria-label="`「${c.title}」往前排`" class="grid h-6 w-9 place-items-center text-[11px] text-[#555] hover:text-[#1B3A5C] disabled:opacity-20" :disabled="i === 0" @click="emit('move', c.id, -1)"><i class="fa-solid fa-chevron-up"></i></button>
            <button type="button" :aria-label="`「${c.title}」往後排`" class="grid h-6 w-9 place-items-center text-[11px] text-[#555] hover:text-[#1B3A5C] disabled:opacity-20" :disabled="i === courses.length - 1" @click="emit('move', c.id, 1)"><i class="fa-solid fa-chevron-down"></i></button>
          </span>
        </li>
      </TransitionGroup>
      <p v-if="courses.length > 1" class="mt-2 text-[12px] leading-[17px] text-[#666]">上到一半的排最前面，其餘由基礎、進階到實戰；想先上哪一門，用箭頭調整</p>

      <h3 class="mt-5 text-[12px] font-bold text-[#666]">排課摘要</h3>
      <div class="mt-2 rounded-xl border border-[#E5E7EB] bg-white p-4">
        <p class="text-[12px] font-bold text-[#666]">第 {{ week + 1 }} 週</p>
        <p class="mt-1 text-[28px] font-black leading-[30px] tracking-[-1px] text-[#111]">{{ hoursIn(blocks) }} <span class="text-[14px] font-bold text-[#444]">小時</span></p>
        <p v-if="blocks.length && !unplaced" class="mt-1.5 text-[12px] text-[#1B3A5C]">✓ 照這個步調，{{ lastDay(blocks) }} 全部上完</p>
      </div>
    </aside>
  </div>
</template>
