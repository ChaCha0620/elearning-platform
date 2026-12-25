<script setup>
import { computed, ref } from 'vue'
import { emptyWeek, planCourses, WEEKDAYS } from '../../utils/coursePlan.js'
import { formatDate } from '../../utils/format.js'
import { mondayOf, slotTime } from '../../utils/week.js'

/** 三步驟的第三步：點選有空的時段，直接算出哪一天上完（和課表是同一套排課） */
const props = defineProps({ course: { type: Object, required: true } })

const periods = [
  { label: '早上', icon: 'sun-horizon', from: 7, to: 9 },
  { label: '下午', icon: 'sun', from: 14, to: 16 },
  { label: '晚上', icon: 'moon', from: 20, to: 22 }
]
/* 一開始先放三個晚上，看得到結果 */
const free = ref(['0-2', '2-2', '4-2'])
const isFree = (d, p) => free.value.includes(`${d}-${p}`)
function toggle(d, p) {
  const key = `${d}-${p}`
  free.value = isFree(d, p) ? free.value.filter((k) => k !== key) : [...free.value, key]
}

const now = new Date()
const plan = computed(() => {
  const availability = emptyWeek()
  for (const key of free.value) {
    const [d, p] = key.split('-').map(Number)
    for (let h = periods[p].from; h < periods[p].to; h++) availability[d][h] = true
  }
  const startDate = mondayOf(now)
  const { blocks } = planCourses({ courseIds: [props.course.id], isDone: () => false, availability, span: 1, startDate, now })
  if (!blocks.length) return null
  /* 一個點是一個上課時段，同一週放在同一排 */
  const first = blocks[0].weekOffset
  const weeks = Array.from({ length: blocks.at(-1).weekOffset - first + 1 }, (_, i) => blocks.filter((b) => b.weekOffset === first + i).length)
  return { sessions: blocks.length, weeks, end: slotTime(startDate, blocks.at(-1)) }
})
const shown = computed(() => plan.value?.weeks.slice(0, 12) || [])
</script>

<template>
  <div>
    <p class="text-[14px] text-mute">以「{{ course.title }}」為例</p>
    <h4 class="mt-1 font-display text-[19px] leading-[1.45] text-ink md:text-[22px]">你什麼時候有空？</h4>
    <div class="mt-5 grid grid-cols-[52px_repeat(7,1fr)] gap-1.5 md:gap-2">
      <span></span><span v-for="w in WEEKDAYS" :key="w" class="text-center text-[14px] text-mute" aria-hidden="true">{{ w }}</span>
      <template v-for="(p, i) in periods" :key="p.label">
        <span class="flex items-center text-[14px] text-body">{{ p.label }}</span>
        <button v-for="(w, d) in WEEKDAYS" :key="w" type="button" :aria-pressed="isFree(d, i)" :aria-label="`星期${w}${p.label} ${p.from} 到 ${p.to} 點`"
          class="grid h-11 place-items-center lg:h-14 rounded-xl text-[18px] transition-all duration-200 active:scale-90" :class="isFree(d, i) ? 'bg-[#0D8361] text-white' : 'bg-sunken text-faint hover:bg-[#CDEFE1]'" @click="toggle(d, i)">
          <AppIcon v-if="isFree(d, i)" :name="p.icon" />
        </button>
      </template>
    </div>

    <div class="mt-6 border-t-2 border-dotted border-line-strong pt-5 lg:mt-8 lg:pt-7">
      <template v-if="plan">
        <p role="status" class="font-display text-[17px] leading-[1.6] text-ink">每週 {{ free.length * 2 }} 小時，<span class="text-[#0B7055]">{{ formatDate(plan.end) }}</span>就能上完</p>
        <p class="mt-0.5 text-[14px] text-mute">共 {{ plan.sessions }} 次，每次 1 小時；一個點就是一次</p>
        <div class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2" aria-hidden="true">
          <span v-for="(n, w) in shown" :key="w" class="flex items-center gap-[5px]">
            <span v-for="k in Math.min(n, 14)" :key="k" class="dot size-3 rounded-full" :class="w === shown.length - 1 && k === n && shown.length === plan.weeks.length ? 'bg-coral ring-4 ring-coral/25' : 'bg-[#0D8361]'" :style="{ animationDelay: `${(w * 3 + k) * 22}ms` }"></span>
          </span>
          <span v-if="plan.weeks.length > shown.length" class="text-[14px] text-mute">還有 {{ plan.weeks.length - shown.length }} 週</span>
        </div>
      </template>
      <p v-else role="status" class="flex min-h-[86px] items-center text-[15px] text-mute">點一下格子，選出你有空的時段。</p>
    </div>
  </div>
</template>

<style scoped>
.dot { animation: dot 0.4s var(--ease-spring) both; }
@keyframes dot { from { scale: 0; } }
</style>
