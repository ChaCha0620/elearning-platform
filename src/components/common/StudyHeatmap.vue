<script setup>
import { computed, onMounted, ref } from 'vue'
import { addDays, mondayOf, toDateKey } from '../../utils/week.js'

const props = defineProps({
  /** { 'YYYY-MM-DD': 章節數 } */
  counts: { type: Object, default: () => ({}) },
  weeks: { type: Number, default: 18 }
})

/* 單一色相由淺到深：0、1、2–3、4 章以上 */
const steps = ['#E9EDF2', '#B7D0EA', '#6C9FD3', '#2A5F9E']
const level = (n) => (n >= 4 ? 3 : n >= 2 ? 2 : n)

const columns = computed(() => {
  const today = new Date()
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

/* 畫面放不下時，先顯示最近幾週 */
const scroller = ref(null)
onMounted(() => { scroller.value.scrollLeft = scroller.value.scrollWidth })
</script>

<template>
  <div>
    <div ref="scroller" class="overflow-x-auto pb-1">
      <div class="flex min-w-max gap-[4px]" role="img" :aria-label="`最近 ${weeks} 週有 ${activeDays} 天完成章節`">
        <div v-for="(col, i) in columns" :key="i" class="flex w-[18px] flex-col gap-[4px]">
          <span class="h-4 whitespace-nowrap text-[11px] text-[#666]">{{ col.month }}</span>
          <span v-for="day in col.days" :key="day.key" :title="day.future ? '' : day.label"
            class="size-[18px] rounded-[4px]" :style="{ backgroundColor: day.future ? 'transparent' : day.color }"></span>
        </div>
      </div>
    </div>
    <p class="mt-2 flex items-center gap-1.5 text-[11px] text-[#666]">
      少<span v-for="c in steps" :key="c" class="size-3 rounded-[3px]" :style="{ backgroundColor: c }"></span>多
    </p>
  </div>
</template>
