<script setup>
import { computed, ref } from 'vue'
import { sessionLengths, timePresets } from '../../data/timePresets.js'
import { HOURS, WEEKDAYS, clock, emptyWeek } from '../../utils/coursePlan.js'

const props = defineProps({
  /** 手上的課平均每小時可以上幾個章節 */
  lessonsPerHour: { type: Number, default: 0 },
  weeklyGoal: { type: Number, required: true }
})
/* slots[星期 0–6][小時] = 是否有空；span 是每次上多久（小時） */
const slots = defineModel({ type: Array, required: true })
const span = defineModel('span', { type: Number, required: true })

const set = (d, h, on) => { slots.value = slots.value.map((day, i) => (i === d ? { ...day, [h]: on } : day)) }

/* 滑鼠可以按住拖曳一整段；觸控與鍵盤是一格一格切換，手指上下滑時才能正常捲動 */
let paint = null
let mouse = false
function down(e, d, h) {
  mouse = e.pointerType === 'mouse'
  if (!mouse || e.button) return
  paint = !slots.value[d][h]
  set(d, h, paint)
  window.addEventListener('pointerup', () => { paint = null }, { once: true })
}
const enter = (d, h) => { if (paint !== null) set(d, h, paint) }
const click = (e, d, h) => { if (!mouse || !e.detail) set(d, h, !slots.value[d][h]) }

/* 方向鍵在格子間移動 */
const grid = ref(null)
const cursor = ref([0, 19])
const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
function onKeydown(e) {
  const step = arrows[e.key]
  if (!step) return
  e.preventDefault()
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
  cursor.value = [clamp(cursor.value[0] + step[0], 0, 6), clamp(cursor.value[1] + step[1], HOURS[0], HOURS.at(-1))]
  grid.value.querySelector(`[data-cell="${cursor.value.join('-')}"]`).focus()
}

const inPreset = (p, d, h) => p.ranges.some(([day, from, to]) => day === d && h >= from && h < to)
const isActive = (p) => (!p.span || p.span === span.value) && WEEKDAYS.every((_, d) => HOURS.every((h) => slots.value[d][h] === inPreset(p, d, h)))
function apply(p) {
  if (p.span) span.value = p.span
  slots.value = WEEKDAYS.map((_, d) => Object.fromEntries(HOURS.map((h) => [h, inPreset(p, d, h)])))
}

/* 每天有空的時段；中間有斷開就分段列出。每次 30 分鐘時，每一格只用前半小時 */
const daily = computed(() => WEEKDAYS.map((name, d) => {
  const on = HOURS.filter((h) => slots.value[d][h])
  const ranges = span.value < 1 ? on.map((h) => `${clock(h)}`) : on.filter((h) => !on.includes(h - 1)).map((from) => {
    let to = from
    while (on.includes(to)) to++
    return `${clock(from)}-${clock(to)}`
  })
  return { name, times: on.length, hours: on.length * span.value, ranges }
}))
const times = computed(() => daily.value.reduce((s, d) => s + d.times, 0))
const total = computed(() => times.value * span.value)
const pace = computed(() => (total.value >= 10 ? '密集衝刺模式' : total.value >= 6 ? '穩定前進模式' : '輕鬆入門模式'))
const fill = (d) => (d >= 5 ? '#5B3FA8' : '#1B3A5C')
</script>

<template>
  <div class="flex flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
    <div class="px-3 py-3 max-md:order-2 md:min-w-0 md:flex-1 md:overflow-y-auto md:px-5">
      <div class="flex">
        <span class="w-[46px] shrink-0"></span>
        <p v-for="(day, d) in daily" :key="d" class="flex flex-1 flex-col items-center gap-0.5 py-1 text-[12px] font-bold">
          <span :class="d >= 5 ? 'text-[#5B3FA8]' : 'text-[#444]'">{{ day.name }}</span>
          <span class="text-[11px]" :class="day.times ? 'text-[#1B3A5C]' : 'text-[#6E6E6E]'"><template v-if="day.times">{{ day.hours }}<span class="max-md:hidden">小</span>時</template><template v-else>—</template></span>
        </p>
      </div>
      <div ref="grid" role="group" aria-label="每週可用時間，用方向鍵移動、空白鍵選取" class="select-none" @keydown="onKeydown">
        <div v-for="h in HOURS" :key="h" class="flex h-9 md:h-8">
          <span class="flex w-[46px] shrink-0 items-center justify-end pr-2 text-[11px] text-[#6E6E6E]">{{ clock(h) }}</span>
          <button v-for="(day, d) in WEEKDAYS" :key="d" type="button" :data-cell="`${d}-${h}`" :tabindex="cursor[0] === d && cursor[1] === h ? 0 : -1"
            :aria-label="`週${day} ${clock(h)}`" :aria-pressed="slots[d][h]" class="flex-1 border-b border-l border-[#ECEFF3] bg-[#FAFBFC] transition-colors focus-visible:z-10" :class="!slots[d][h] && 'hover:bg-[#EEF2F7]'"
            :style="slots[d][h] ? { background: span < 1 ? `linear-gradient(${fill(d)} 50%, ${fill(d)}24 50%)` : fill(d) } : null"
            @pointerdown="down($event, d, h)" @pointerenter="enter(d, h)" @click="click($event, d, h)" @focus="cursor = [d, h]"></button>
        </div>
      </div>
      <p class="mt-3 text-[12px] text-[#666]"><span class="[@media(hover:none)]:hidden">🖱️ 可拖曳連續選取整段時間</span><span class="[@media(hover:hover)]:hidden">點一下選取，再點一下取消</span><template v-if="span < 1">；每一格只上前 30 分鐘，其餘是休息時間</template></p>
    </div>

    <aside class="border-[#E5E7EB] bg-[#FAFBFC] max-md:contents md:w-[250px] md:shrink-0 md:overflow-y-auto md:border-l md:px-5 md:py-4">
      <section class="bg-[#FAFBFC] max-md:order-1 max-md:border-b max-md:border-[#E5E7EB] max-md:px-4 max-md:py-3">
        <h3 id="span-title" class="text-[12px] font-bold text-[#666]">每次上多久</h3>
        <div role="radiogroup" aria-labelledby="span-title" class="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-[#EEF1F5] p-1">
          <button v-for="s in sessionLengths" :key="s.value" type="button" role="radio" :aria-checked="span === s.value" class="min-h-11 rounded-lg px-1 text-[13px] font-bold leading-4 transition-all"
            :class="span === s.value ? 'bg-white text-[#1B3A5C] shadow-sm' : 'text-[#555] hover:text-[#111]'" @click="span = s.value">{{ s.label }}<span class="block text-[11px] font-normal text-[#666]">{{ s.note }}</span></button>
        </div>

        <h3 class="mt-4 text-[12px] font-bold text-[#666]">快速套用</h3>
        <div class="mt-2 grid grid-cols-2 gap-2 md:grid-cols-1">
          <button v-for="p in timePresets" :key="p.label" type="button" :aria-pressed="isActive(p)" class="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors first:max-md:col-span-2 md:gap-3 md:px-4"
            :class="isActive(p) ? 'border-[#1B3A5C] bg-[#EEF2F7]' : 'border-[#E5E7EB] bg-white hover:border-[#1B3A5C]/30 hover:bg-[#EEF2F7]'" @click="apply(p)">
            <span class="text-[16px]" aria-hidden="true">{{ p.icon }}</span>
            <span class="min-w-0">
              <span class="block text-[13px] font-bold text-[#111]">{{ p.label }}</span>
              <span class="block text-[11px] text-[#666]">{{ p.note }}</span>
            </span>
          </button>
        </div>
        <button v-if="total" type="button" class="mt-1 min-h-9 text-[12px] text-[#666] transition-colors hover:text-[#111]" @click="slots = emptyWeek()">× 清除全部時段</button>
      </section>

      <section class="bg-[#FAFBFC] max-md:order-3 max-md:border-t max-md:border-[#E5E7EB] max-md:px-4 max-md:py-4 md:mt-4">
        <h3 class="text-[12px] font-bold text-[#666]">本週摘要</h3>
        <div class="mt-2 rounded-xl border border-[#E5E7EB] bg-white p-4">
          <p class="text-[24px] font-black leading-[26px] tracking-[-0.96px] text-[#111]">{{ total }} <span class="text-[14px] font-bold text-[#444]">小時 / 週</span></p>
          <p v-if="!total" class="mt-1 text-[12px] text-[#666]">尚未選取</p>
          <template v-else>
            <p class="mt-1 text-[12px] text-[#1B3A5C]">✓ {{ pace }}，每週 {{ times }} 次</p>
            <p v-if="lessonsPerHour" class="mt-0.5 text-[12px] text-[#666]">預估每週完成 {{ span < 1 ? times : Math.round(total * lessonsPerHour) }} 個單元</p>
            <p v-if="total !== weeklyGoal" class="mt-0.5 text-[12px] leading-[17px] text-[#666]">儲存後，每週學習目標會從 {{ weeklyGoal }} 改成 {{ total }} 小時</p>
          </template>
        </div>
        <ul v-if="total" class="mt-2 space-y-1.5">
          <template v-for="day in daily" :key="day.name">
            <li v-if="day.times" class="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[12px]">
              <b class="shrink-0 text-[#1B3A5C]">週{{ day.name }}</b>
              <span class="min-w-0 flex-1 text-[#666]">{{ day.ranges.join('、') }}</span>
              <b class="shrink-0 text-[#1B3A5C]">{{ day.hours }}小時</b>
            </li>
          </template>
        </ul>
      </section>
    </aside>
  </div>
</template>
