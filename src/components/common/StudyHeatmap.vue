<script setup>
import { computed, ref } from 'vue'
import { addDays, mondayOf, studyDay, toDateKey } from '../../utils/week.js'

const props = defineProps({
  /** { 'YYYY-MM-DD': 章節數 } */
  counts: { type: Object, default: () => ({}) },
  weeks: { type: Number, default: 18 }
})

/* 單一色相由淺到深：0、1、2–3、4 章以上 */
const steps = ['#E3E9F2', '#A9C9EA', '#5E96CF', '#28598F']
const active = ref(null)
const level = (n) => (n >= 4 ? 3 : n >= 2 ? 2 : n)

const columns = computed(() => {
  const today = studyDay(new Date())
  const start = addDays(mondayOf(today), -(props.weeks - 1) * 7)
  return Array.from({ length: props.weeks }, (_, w) => {
    const first = addDays(start, w * 7)
    return {
      month: w === 0 || first.getDate() <= 7 ? `${first.getMonth() + 1}月` : '',
      days: Array.from({ length: 7 }, (_, d) => {
        const date = addDays(first, d)
        const n = props.counts[toDateKey(date)] || 0
        return { key: toDateKey(date), future: date > today, color: steps[level(n)], label: `${date.getMonth() + 1}/${date.getDate()}：${n} 章` }
      })
    }
  })
})
const activeDays = computed(() => columns.value.flatMap((c) => c.days).filter((d) => props.counts[d.key]).length)
</script>

<template>
  <div>
    <div class="grid max-w-[460px] gap-[5px]" :style="{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }" role="img" :aria-label="`最近 ${weeks} 週有 ${activeDays} 天完成章節`" @mouseleave="active = null">
      <div v-for="(col, i) in columns" :key="i" class="flex min-w-0 flex-col gap-[5px]">
        <span class="h-5 whitespace-nowrap text-[13px] text-mute">{{ col.month }}</span>
        <span v-for="day in col.days" :key="day.key" class="aspect-square w-full rounded-full transition-transform duration-200 hover:scale-135" :style="{ backgroundColor: day.future ? 'transparent' : day.color }" @mouseenter="active = day.future ? null : day.label" @click="active = day.future ? null : day.label"></span>
      </div>
    </div>
    <p class="mt-4 flex max-w-[460px] items-center justify-between text-[14px] text-mute">
      <span class="text-body">{{ active || `最近 ${weeks} 週有 ${activeDays} 天上課` }}</span>
      <span class="flex items-center gap-1.5">少<span v-for="c in steps" :key="c" class="size-3.5 rounded-full" :style="{ backgroundColor: c }"></span>多</span>
    </p>
  </div>
</template>
