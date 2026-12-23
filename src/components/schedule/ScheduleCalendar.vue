<script setup>
import { computed } from 'vue'
import StationCode from '../common/StationCode.vue'
import ScheduleCourseBlock from './ScheduleCourseBlock.vue'

const props = defineProps({
  days: {
    type: Array,
    default: () => []
    /* { dayLabel, dateNum, dateSuffix, isToday } */
  },
  timeSlots: {
    type: Array,
    default: () => []
    /* string[], e.g. ['14:00','15:00',...] */
  },
  courseBlocks: {
    type: Array,
    default: () => []
    /* { id, dayIndex(0-6), startSlotIndex, spanSlots, courseId, title, chapter, timeRange } */
  },
  legends: {
    type: Array,
    default: () => []
    /* { label, courseId } */
  },
  currentWeekOffset: {
    type: Number,
    default: 0
  },
  totalWeeks: {
    type: Number,
    default: 1
  },
  thisWeekOffset: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['prev-week', 'next-week', 'this-week', 'open'])

/* 手機放不下七天的格子，改成一天一段的清單 */
const byDay = computed(() => props.days.map((d, i) => ({
  ...d, blocks: props.courseBlocks.filter((b) => b.dayIndex === i).sort((a, b) => a.startSlotIndex - b.startSlotIndex)
})).filter((d) => d.blocks.length || d.isToday))
const ROW = 84
</script>

<template>
  <section>
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="currentWeekOffset === 0" @click="emit('prev-week')">上週</button>
        <button type="button" class="btn btn-sm" :class="currentWeekOffset !== thisWeekOffset && 'btn-ghost'" title="回到本週" @click="emit('this-week')">本週</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="currentWeekOffset >= totalWeeks - 1" @click="emit('next-week')">下週</button>
      </div>
      <ul class="flex flex-wrap gap-x-5 gap-y-1.5">
        <li v-for="legend in legends" :key="legend.courseId" class="flex items-center gap-2 text-note"><StationCode :course-id="legend.courseId" />{{ legend.label }}</li>
      </ul>
    </div>

    <!-- 手機 -->
    <ol class="mt-5 md:hidden">
      <li v-for="d in byDay" :key="d.dayLabel" class="border-t border-line py-4">
        <h3 class="text-ui">{{ d.dayLabel }} {{ d.dateSuffix.slice(1) }}/{{ d.dateNum }}<span v-if="d.isToday" class="ml-2 rounded-[4px] bg-sun px-1.5 font-sans text-note">今天</span></h3>
        <p v-if="!d.blocks.length" class="mt-1 text-ink-2">今天沒有排課。</p>
        <button v-for="b in d.blocks" :key="b.id" type="button" class="mt-2 flex w-full items-start gap-3 rounded-lg py-1.5 text-left" @click="emit('open', b.block)">
          <span class="w-[92px] shrink-0 tabular-nums text-ink-2">{{ b.timeRange }}</span>
          <StationCode :course-id="b.courseId" />
          <span class="min-w-0 flex-1">{{ b.chapter }}</span>
          <i v-if="b.done" class="fa-solid fa-check mt-1 text-ok" role="img" aria-label="已完成"></i>
        </button>
      </li>
    </ol>

    <!-- 平板與桌機 -->
    <div class="mt-5 overflow-x-auto max-md:hidden">
      <div class="min-w-[680px]">
        <div class="grid border-b border-line" :style="{ gridTemplateColumns: '56px repeat(7, 1fr)' }">
          <span></span>
          <p v-for="(day, i) in days" :key="i" class="px-2 pb-2 pt-1 text-center" :class="day.isToday && 'rounded-t-lg bg-sun font-bold'">{{ day.dayLabel }}
            <span class="font-title text-lead font-bold">{{ day.dateNum }}</span></p>
        </div>
        <div class="relative">
          <div v-for="slot in timeSlots" :key="slot" class="grid border-b border-line" :style="{ gridTemplateColumns: '56px repeat(7, 1fr)', height: ROW + 'px' }">
            <span class="pr-3 pt-1 text-right text-note tabular-nums text-ink-3">{{ slot }}</span>
            <span v-for="di in 7" :key="di" class="border-l border-line" :class="days[di - 1]?.isToday && 'bg-sun-soft'"></span>
          </div>
          <ScheduleCourseBlock v-for="block in courseBlocks" :key="block.id" :courseId="block.courseId" :title="block.title"
            :chapter="block.chapter" :timeRange="block.timeRange" :done="block.done" @click="emit('open', block.block)" :style="{
              top: block.startSlotIndex * ROW + 'px',
              left: `calc(56px + ${block.dayIndex} * ((100% - 56px) / 7))`,
              width: `calc((100% - 56px) / 7)`,
              height: block.spanSlots * ROW + 'px'
            }" />
        </div>
      </div>
    </div>
  </section>
</template>
