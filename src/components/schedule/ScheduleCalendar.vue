<script setup>
import { onMounted, ref } from 'vue'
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
    /* { id, dayIndex(0-6), startSlotIndex, spanSlots, title, chapter, timeRange, color } */
  },
  legends: {
    type: Array,
    default: () => []
    /* { label, color } */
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

/* 窄螢幕放不下七天，先捲到今天 */
const scroller = ref(null)
onMounted(() => {
  const el = scroller.value
  const today = props.days.findIndex((d) => d.isToday)
  if (today > 0 && el.scrollWidth > el.clientWidth) el.scrollLeft = ((el.scrollWidth - 56) / 7) * today
})
</script>

<template>
  <section class="flex flex-col gap-4">
    <!-- Toolbar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <!-- Legend -->
        <div class="flex flex-wrap items-center gap-3">
          <div v-for="legend in legends" :key="legend.label" class="flex items-center gap-[5px]">
            <span class="size-[10px] rounded-[2px]" :style="{ backgroundColor: legend.color }" />
            <span class="text-[13px] text-[#444]">{{ legend.label }}</span>
          </div>
        </div>

        <!-- Week nav -->
        <div class="flex items-center gap-0">
          <button
            class="rounded-lg border border-[#E5E7EB] px-3 py-[7px] text-[12px] text-[#444] transition-colors duration-150 hover:bg-[#F8F9FA] disabled:opacity-30"
            :disabled="currentWeekOffset === 0" @click="emit('prev-week')">
            ‹ 上週
          </button>
          <button class="mx-1 rounded-lg bg-[#3672B5] px-3 py-[7px] text-[12px] font-semibold text-white transition-colors duration-150 hover:bg-[#2D5F97]"
            title="回到本週" @click="emit('this-week')">
            {{ currentWeekOffset === thisWeekOffset ? '本週' : `第 ${currentWeekOffset + 1} 週` }}
          </button>
          <button
            class="rounded-lg border border-[#E5E7EB] px-3 py-[7px] text-[12px] text-[#444] transition-colors duration-150 hover:bg-[#F8F9FA] disabled:opacity-30"
            :disabled="currentWeekOffset >= totalWeeks - 1" @click="emit('next-week')">
            下週 ›
          </button>
        </div>
    </div>

    <!-- Calendar grid -->
    <div class="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
      <!-- Scrollable area (header + time rows share same scroll context for alignment) -->
      <div ref="scroller" class="max-h-[600px] overflow-auto">
        <div class="min-w-[720px]">
        <!-- Day headers (sticky) -->
        <div class="sticky top-0 z-20 grid border-b border-[#E5E7EB] bg-white"
          :style="{ gridTemplateColumns: '56px repeat(7, 1fr)' }">
          <!-- Empty corner -->
          <div class="sticky left-0 z-10 border-r border-[#E5E7EB] bg-white" />

          <div v-for="(day, i) in days" :key="i"
            class="flex flex-col gap-1 border-r border-[#E5E7EB] px-3 pt-[14px] pb-3 last:border-r-0"
            :class="day.isToday ? 'bg-[#EEF2F7]' : ''">
            <span class="text-[11px] font-semibold uppercase tracking-[0.55px]"
              :class="day.isToday ? 'text-[#1B3A5C]' : 'text-[#5F6673]'">
              {{ day.dayLabel }}
            </span>
            <span class="text-[18px] font-extrabold tracking-[-0.54px]"
              :class="day.isToday ? 'text-[#1B3A5C]' : (i >= 5 ? 'text-[#5F6673]' : 'text-[#111]')">
              {{ day.dateNum }}<span class="text-[11px] font-normal text-[#5F6673]">{{ day.dateSuffix }}</span>
            </span>
          </div>
        </div>

        <!-- Time rows -->
        <div class="relative">
          <div v-for="(slot, si) in timeSlots" :key="si" class="grid border-b border-[#F0F2F5] last:border-b-0"
            :style="{ gridTemplateColumns: '56px repeat(7, 1fr)', height: '72px' }">
            <!-- Time label -->
            <div class="sticky left-0 z-10 flex items-start justify-end border-r bg-white border-[#E5E7EB] pr-[10px] pt-2">
              <span class="text-[11px] tracking-[0.3px] text-[#5F6673]">{{ slot }}</span>
            </div>
            <!-- Day cells -->
            <div v-for="di in 7" :key="di" class="border-r border-[#F0F2F5] last:border-r-0"
              :class="days[di - 1]?.isToday ? 'bg-[#EEF2F7]/30' : ''" />
          </div>

          <!-- Course blocks (absolutely positioned) -->
          <ScheduleCourseBlock v-for="block in courseBlocks" :key="block.id" :title="block.title"
            :chapter="block.chapter" :timeRange="block.timeRange" :color="block.color" :done="block.done" @click="emit('open', block.block)" :style="{
              top: (block.startSlotIndex * 72 + block.offsetPx) + 'px',
              left: `calc(56px + ${block.dayIndex} * ((100% - 56px) / 7))`,
              width: `calc((100% - 56px) / 7)`,
              height: block.spanSlots * 72 + 'px'
            }" />
        </div>
        </div>
      </div>
    </div>
  </section>
</template>
