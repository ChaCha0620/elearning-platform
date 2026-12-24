<script setup>
import { computed } from 'vue'
import DayList from './DayList.vue'
import ScheduleCourseBlock from './ScheduleCourseBlock.vue'
import { clock } from '../../utils/coursePlan.js'

const props = defineProps({
  /** 這一週的七天 [{ label, day, month, isToday }] */
  days: { type: Array, required: true },
  /** 要顯示的時間（小時）；整份課表用不到的時間不佔畫面 */
  hours: { type: Array, required: true },
  /** 這一週的方塊 [{ dayIdx, startHour, title, chapter, timeRange, color, done }] */
  blocks: { type: Array, required: true },
  week: { type: Number, required: true },
  weeks: { type: Number, required: true },
  thisWeek: { type: Number, required: true }
})
defineEmits(['go', 'open'])

const ROW = 72
const legends = computed(() => [...new Map(props.blocks.map((b) => [b.courseId, b])).values()])
/* 手機：有課的日子，加上今天 */
const list = computed(() => props.days.map((d, i) => ({
  label: d.label, date: `${d.month}/${d.day}`, isToday: d.isToday,
  items: props.blocks.filter((b) => b.dayIdx === i).map((b) => ({ ...b, key: b.startHour }))
})).filter((d) => d.items.length || d.isToday))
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
      <DayList :days="list" action="點一下開始上課" @pick="$emit('open', $event)" />
    </div>

    <div class="relative mt-4 overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white" :class="blocks.length && 'max-md:hidden'">
      <div class="md:min-w-[720px]" :class="!blocks.length && 'max-md:pointer-events-none'">
        <div class="grid grid-cols-[44px_repeat(7,1fr)] border-b border-[#E5E7EB] md:grid-cols-[56px_repeat(7,1fr)]">
          <span class="border-r border-[#E5E7EB]"></span>
          <p v-for="d in days" :key="d.label" class="border-r border-[#E5E7EB] py-3 last:border-r-0 max-md:text-center md:px-3 md:pt-3.5" :class="d.isToday && 'bg-[#EEF2F7]'">
            <span class="block text-[12px] font-semibold" :class="d.isToday ? 'text-[#1B3A5C]' : 'text-[#666]'"><span class="max-md:hidden">週</span>{{ d.label.slice(1) }}</span>
            <span class="text-[16px] font-extrabold tracking-[-0.54px] md:text-[18px]" :class="d.isToday ? 'text-[#1B3A5C]' : 'text-[#111]'">{{ d.day }}<span class="text-[12px] font-normal text-[#6E6E6E] max-md:hidden">/{{ d.month }}</span></span>
          </p>
        </div>
        <div class="relative">
          <div v-for="(h, i) in hours" :key="h" class="grid grid-cols-[44px_repeat(7,1fr)] md:grid-cols-[56px_repeat(7,1fr)]" :class="i && (h - hours[i - 1] > 1 ? 'border-t-2 border-dashed border-[#D9DDE4]' : 'border-t border-[#F0F2F5]')" :style="{ height: ROW + 'px' }">
            <span class="border-r border-[#E5E7EB] pr-1.5 pt-2 text-right text-[11px] text-[#6E6E6E] md:pr-2.5">{{ clock(h) }}</span>
            <span v-for="d in days" :key="d.label" class="border-r border-[#F0F2F5] last:border-r-0" :class="d.isToday && 'bg-[#EEF2F7]/40'"></span>
          </div>
          <ScheduleCourseBlock v-for="b in blocks" :key="`${b.dayIdx}-${b.startHour}`" :title="b.title" :chapter="b.chapter" :time-range="b.timeRange" :color="b.color" :done="b.done"
            :style="{ top: `${hours.indexOf(b.startHour) * ROW + 2}px`, height: `${ROW - 4}px`, left: `calc(56px + ${b.dayIdx} * (100% - 56px) / 7 + 2px)`, width: 'calc((100% - 56px) / 7 - 4px)' }" @click="$emit('open', b)" />
          <slot></slot>
        </div>
      </div>
    </div>
  </section>
</template>
