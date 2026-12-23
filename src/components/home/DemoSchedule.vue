<script setup>
import { computed, ref } from 'vue'
import { getLessons } from '../../data/curriculum.js'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/learningPaths.js'
import { buildSchedule } from '../../utils/scheduler.js'
import { mondayOf } from '../../utils/week.js'

/* 直接用正式的排課程式，換時段或封鎖格子都會真的重排 */
const presets = [
  { label: '平日晚上', on: (d, h) => d < 5 && h >= 19 && h < 21 },
  { label: '週末下午', on: (d, h) => d > 4 && h >= 14 && h < 18 },
  { label: '早起一小時', on: (d, h) => h === 7 }
]
const active = ref(0)
const preset = computed(() => presets[active.value])
const blocked = ref([])
const start = mondayOf(new Date())
const list = [5, 12].map((id) => ({ id, lessons: getLessons(id).slice(0, 14), title: getCourse(id).framework, color: getDomain(getCourse(id).category).color }))

const hours = computed(() => Array.from({ length: 24 }, (_, h) => h).filter((h) => [0, 5].some((d) => preset.value.on(d, h))))
const availability = computed(() => Array.from({ length: 7 }, (_, d) => Object.fromEntries(hours.value.map((h) => [h, preset.value.on(d, h)]))))
const plan = computed(() => buildSchedule({ courses: list, availability: availability.value, blocked: blocked.value, startDate: start, now: start }))
const cell = (d, h) => {
  const b = plan.value.blocks.find((x) => x.weekOffset === 0 && x.dayIdx === d && x.startHour === h)
  return b && { ...b, ...list.find((c) => c.id === b.courseId) }
}
const isBlocked = (d, h) => blocked.value.some((b) => b.dayIdx === d && b.hour === h)
const weeks = computed(() => Math.max(...plan.value.blocks.map((b) => b.weekOffset)) + 1)

function choose(i) { active.value = i; blocked.value = [] }
function toggle(d, h) {
  if (!availability.value[d][h]) return
  blocked.value = isBlocked(d, h) ? blocked.value.filter((b) => b.dayIdx !== d || b.hour !== h) : [...blocked.value, { dayIdx: d, hour: h, weekOffset: 0 }]
}
</script>

<template>
  <div>
    <div class="flex flex-wrap gap-2">
      <button v-for="(p, i) in presets" :key="p.label" type="button" :aria-pressed="active === i" @click="choose(i)"
        class="rounded-full px-4 py-2 text-[13px] font-semibold transition-colors"
        :class="active === i ? 'bg-[#0D2238] text-white' : 'bg-white text-[#444] ring-1 ring-inset ring-[#D9DDE4] hover:bg-[#F3F5F8]'">{{ p.label }}</button>
    </div>
    <div class="mt-4 grid grid-cols-[40px_repeat(7,1fr)] gap-1 text-center">
      <span></span>
      <span v-for="d in '一二三四五六日'" :key="d" class="pb-1 text-[12px] font-semibold text-[#5F6673]">{{ d }}</span>
      <template v-for="h in hours" :key="h">
        <span class="pt-2 text-right text-[11px] text-[#5F6673]">{{ h }}:00</span>
        <button v-for="d in 7" :key="d" type="button" :disabled="!availability[d - 1][h]" @click="toggle(d - 1, h)"
          :aria-label="`星期${'一二三四五六日'[d - 1]} ${h} 點，${isBlocked(d - 1, h) ? '已標為沒空' : cell(d - 1, h)?.title || '沒有課'}`"
          class="flex min-h-[58px] flex-col items-center justify-center overflow-hidden rounded-[8px] px-0.5 text-[11px] font-bold leading-4 transition-all duration-200"
          :class="isBlocked(d - 1, h) ? 'bg-[#FDE8E8] text-[#B42318]' : cell(d - 1, h) ? 'text-white hover:brightness-110' : 'bg-[#EDF0F4]'"
          :style="!isBlocked(d - 1, h) && cell(d - 1, h) ? { background: cell(d - 1, h).color } : {}">
          <template v-if="isBlocked(d - 1, h)">沒空</template>
          <template v-else-if="cell(d - 1, h)">{{ cell(d - 1, h).title }}<span class="font-medium opacity-85">{{ cell(d - 1, h).section.replace('~', '–') }}</span></template>
        </button>
      </template>
    </div>
    <p class="mt-4 text-[13px] text-[#555]" aria-live="polite">點一下方塊，把那個時段標成沒空，後面的章節會自動往後補。目前 <b class="text-[#111]">{{ weeks }} 週</b>可以上完。</p>
  </div>
</template>
