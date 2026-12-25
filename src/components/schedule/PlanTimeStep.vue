<script setup>
import { computed, ref } from 'vue'
import { sessionLengths, timePresets } from '../../data/timePresets.js'
import { HOURS, NIGHT_END, WEEKDAYS, clock, emptyWeek, isNight } from '../../utils/coursePlan.js'

defineProps({
  /** 手上的課平均每小時可以上幾個章節 */
  lessonsPerHour: { type: Number, default: 0 },
  weeklyGoal: { type: Number, required: true }
})
/* slots[星期 0–6][小時] = 是否有空；span 是每次上多久（小時） */
const slots = defineModel({ type: Array, required: true })
const span = defineModel('span', { type: Number, required: true })

const set = (d, h, on) => { slots.value = slots.value.map((day, i) => (i === d ? { ...day, [h]: on } : day)) }

/* 凌晨與清晨平常收起來；已經選了那時候的時段就直接展開 */
const nightTimes = computed(() => slots.value.reduce((n, day) => n + HOURS.filter((h) => isNight(h) && day[h]).length, 0))
const night = ref(nightTimes.value > 0)
const rows = computed(() => HOURS.filter((h) => night.value || !isNight(h)))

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
  cursor.value = [clamp(cursor.value[0] + step[0], 0, 6), clamp(cursor.value[1] + step[1], rows.value[0], rows.value.at(-1))]
  grid.value.querySelector(`[data-cell="${cursor.value.join('-')}"]`).focus()
}

const inPreset = (p, d, h) => p.ranges.some(([day, from, to]) => day === d && h >= from && h < to)
const isActive = (p) => (!p.span || p.span === span.value) && WEEKDAYS.every((_, d) => HOURS.every((h) => slots.value[d][h] === inPreset(p, d, h)))
function apply(p) {
  if (p.span) span.value = p.span
  slots.value = WEEKDAYS.map((_, d) => Object.fromEntries(HOURS.map((h) => [h, inPreset(p, d, h)])))
  if (nightTimes.value) night.value = true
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
const fill = (d) => (d >= 5 ? '#7C3AED' : 'var(--color-brand)')
function shapeOf(d, h) {
  if (!slots.value[d][h]) return null
  const half = span.value < 1
  const up = !half && slots.value[d][h - 1] ? 0 : 11
  const down = !half && slots.value[d][h + 1] ? 0 : 11
  return { inset: `${up ? '2px' : 0} 5px ${half ? '50%' : down ? '2px' : 0}`, borderRadius: `${up}px ${up}px ${down}px ${down}px`, background: fill(d) }
}
</script>

<template>
  <div class="flex flex-1 flex-col overflow-y-auto border-t border-line md:flex-row md:overflow-hidden">
    <div class="px-3 py-4 max-md:order-2 md:min-w-0 md:flex-1 md:overflow-y-auto md:pl-5 md:pr-6">
      <div class="flex">
        <span class="w-[46px] shrink-0"></span>
        <p v-for="(day, d) in daily" :key="d" class="flex flex-1 flex-col items-center gap-0.5 pb-1.5 text-[15px]">
          <span class="font-display" :style="{ color: day.times ? fill(d) : 'var(--color-body)' }">{{ day.name }}</span>
          <span class="whitespace-nowrap text-[12px]" :class="day.times ? 'font-semibold text-ink' : 'text-mute'"><template v-if="day.times">{{ day.hours }}<span class="max-md:hidden">小</span>時</template><template v-else>—</template></span>
        </p>
      </div>
      <button type="button" :aria-expanded="night" class="mb-1.5 flex min-h-10 w-full items-center gap-2 rounded-[14px] bg-page px-3 text-left text-[14px] text-body transition-colors hover:bg-brand-soft hover:text-brand-deep" @click="night = !night">
        <AppIcon name="moon-duotone" class="text-[20px] text-brand" />
        <span class="min-w-0 flex-1">凌晨與清晨<span :class="nightTimes && 'max-sm:hidden'"> {{ clock(0) }}–{{ clock(NIGHT_END) }}</span><b v-if="nightTimes" class="ml-2 font-semibold text-brand-deep">已選 {{ nightTimes }} 格</b></span>
        {{ night ? '收起' : '展開' }}<AppIcon name="caret-down" class="text-[12px] transition-transform duration-300" :class="night && 'rotate-180'" />
      </button>
      <p v-if="night" class="px-1 pb-2 text-[13px] leading-[1.6] text-mute">過了午夜算隔天：週五熬夜到 01:00，要選週六的 00:00</p>
      <div ref="grid" role="group" aria-label="每週可用時間，用方向鍵移動、空白鍵選取" class="select-none" @keydown="onKeydown">
        <div v-for="h in rows" :key="h" class="flex h-9 md:h-[31px]">
          <span class="flex w-[46px] shrink-0 items-center justify-end pr-2.5 text-[12px] tabular-nums text-mute">{{ clock(h) }}</span>
          <button v-for="(day, d) in WEEKDAYS" :key="d" type="button" :data-cell="`${d}-${h}`" :tabindex="cursor[0] === d && cursor[1] === h ? 0 : -1"
            :aria-label="`週${day} ${clock(h)}`" :aria-pressed="slots[d][h]" class="cell" @pointerdown="down($event, d, h)" @pointerenter="enter(d, h)" @click="click($event, d, h)" @focus="cursor = [d, h]"><span :style="shapeOf(d, h)"></span></button>
        </div>
      </div>
      <p class="mt-3 flex items-center gap-1.5 px-1 text-[14px] leading-[1.6] text-mute"><AppIcon name="hand-pointing-duotone" class="text-[19px]" /><span><span class="[@media(hover:none)]:hidden">按住拖曳，可以連續選取一整段時間</span><span class="[@media(hover:hover)]:hidden">點一下選取，再點一下取消</span><template v-if="span < 1">；每一格只上前 30 分鐘，其餘是休息時間</template></span></p>
    </div>

    <aside class="border-line bg-page max-md:contents md:w-[290px] md:shrink-0 md:overflow-y-auto md:p-5">
      <section class="bg-page max-md:order-1 max-md:px-4 max-md:py-4">
        <h3 id="span-title" class="text-[15px] text-ink">每次上多久</h3>
        <div role="radiogroup" aria-labelledby="span-title" class="mt-2 grid grid-cols-2 gap-1 rounded-[18px] bg-sunken p-1.5">
          <button v-for="s in sessionLengths" :key="s.value" type="button" role="radio" :aria-checked="span === s.value" class="min-h-[52px] rounded-[13px] px-1 font-display text-[15px] leading-[1.3] transition-all"
            :class="span === s.value ? 'bg-white text-ink shadow-sm' : 'text-body hover:text-ink'" @click="span = s.value">{{ s.label }}<span class="block font-sans text-[12px] text-mute">{{ s.note }}</span></button>
        </div>

        <h3 class="mt-5 text-[15px] text-ink">快速套用</h3>
        <div class="mt-2 grid grid-cols-2 gap-2 md:grid-cols-1">
          <button v-for="p in timePresets" :key="p.label" type="button" :aria-pressed="isActive(p)" class="flex items-center gap-3 rounded-[16px] px-3 py-2 text-left transition-[background-color,box-shadow] max-md:gap-2.5"
            :class="isActive(p) ? 'bg-brand-soft ring-2 ring-inset ring-brand' : 'bg-white shadow-sm hover:shadow-md'" @click="apply(p)">
            <AppIcon :name="p.icon" class="text-[27px] text-brand" />
            <span class="min-w-0">
              <span class="block font-display text-[15px] leading-[1.4] text-ink">{{ p.label }}</span>
              <span class="flex flex-wrap gap-x-1.5 text-[12px] leading-[1.45] text-mute"><span v-for="t in p.when" :key="t" class="whitespace-nowrap">{{ t }}</span></span>
            </span>
          </button>
        </div>
        <button v-if="total" type="button" class="mt-1.5 flex min-h-10 items-center gap-1.5 px-1 text-[14px] text-body transition-colors hover:text-bad" @click="slots = emptyWeek()"><AppIcon name="x" class="text-[13px]" />清除全部時段</button>
      </section>

      <section class="bg-page max-md:order-3 max-md:px-4 max-md:pb-6 max-md:pt-2 md:mt-4">
        <h3 class="text-[15px] text-ink">本週摘要</h3>
        <div class="mt-2 rounded-[18px] bg-white p-4 shadow-sm">
          <p class="font-display text-[34px] leading-none text-ink">{{ total }}<span class="ml-1.5 text-[15px]">小時 / 週</span></p>
          <p v-if="!total" class="mt-2 text-[14px] text-mute">尚未選取</p>
          <template v-else>
            <p class="mt-2 text-[14px] font-semibold text-brand-deep">{{ pace }}，每週 {{ times }} 次</p>
            <p v-if="lessonsPerHour" class="mt-0.5 text-[14px] text-body">預估每週完成 {{ span < 1 ? times : Math.round(total * lessonsPerHour) }} 個單元</p>
            <p v-if="nightTimes" class="mt-0.5 text-[13px] leading-[1.55] text-mute">有 {{ nightTimes }} 格在凌晨或清晨，記得留時間睡覺</p>
            <p v-if="total !== weeklyGoal" class="mt-0.5 text-[13px] leading-[1.55] text-mute">儲存後，每週學習目標會從 {{ weeklyGoal }} 改成 {{ total }} 小時</p>
            <ul class="mt-3 grid gap-1.5 border-t-2 border-dotted border-line pt-3">
              <template v-for="(day, d) in daily" :key="day.name">
                <li v-if="day.times" class="flex items-baseline gap-2 text-[14px]">
                  <span class="size-2 shrink-0 self-center rounded-full" :style="{ background: fill(d) }"></span><b class="shrink-0 font-semibold text-ink">週{{ day.name }}</b>
                  <span class="min-w-0 flex-1 text-mute">{{ day.ranges.join('、') }}</span>
                  <span class="shrink-0 text-ink">{{ day.hours }} 小時</span>
                </li>
              </template>
            </ul>
          </template>
        </div>
      </section>
    </aside>
  </div>
</template>

<style scoped>
/* 沒選的是一個點，選起來長成一格；上下連著的會接成一條 */
.cell { position: relative; flex: 1; touch-action: pan-y; }
.cell span { position: absolute; inset: calc(50% - 4px); border-radius: 99px; background: var(--color-line-strong); transition: inset 0.26s var(--ease-out), border-radius 0.26s, background-color 0.16s; }
.cell:hover span { background: var(--color-sky); }
.cell:focus-visible { z-index: 1; border-radius: 10px; }
</style>
