<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { calm } from '../../utils/motion.js'

const props = defineProps({
  /** [{ key, label, current, target, gap }]，分數皆為 0–100 */
  dimensions: { type: Array, required: true },
  color: { type: String, default: '#3672B5' },
  title: { type: String, default: '' }
})

const WIDTH = 460
const HEIGHT = 376
const CX = WIDTH / 2
const CY = HEIGHT / 2
const RADIUS = 128
const RINGS = [25, 50, 75, 100]

const active = ref(null)

function point(index, value) {
  const angle = (Math.PI * 2 * index) / props.dimensions.length - Math.PI / 2
  return { x: CX + Math.cos(angle) * RADIUS * (value / 100), y: CY + Math.sin(angle) * RADIUS * (value / 100) }
}

const polygon = (valueOf) =>
  props.dimensions.map((d, i) => { const p = point(i, valueOf(d, i)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}` }).join(' ')

/* 換領域或分數變了，圖形從原本的樣子慢慢變過去 */
const shown = ref(props.dimensions.map(() => 0))
let frame = 0
watch(() => props.dimensions.map((d) => d.current), (to) => {
  cancelAnimationFrame(frame)
  if (calm()) { shown.value = to; return }
  const from = to.map((_, i) => shown.value[i] ?? 0)
  const start = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - start) / 750)
    const ease = 1 - (1 - t) ** 4
    shown.value = to.map((v, i) => from[i] + (v - from[i]) * ease)
    if (t < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}, { immediate: true })
onBeforeUnmount(() => cancelAnimationFrame(frame))

/* 太長的技能名稱折成兩行，避免超出圖表：有空白就從空白斷開，左右兩側的中文名稱從「與」斷開 */
function wrap(label, onSide) {
  const and = label.indexOf('與')
  if (onSide && label.length > 6 && and > 0 && !label.includes(' ')) return [label.slice(0, and), label.slice(and)]
  if (label.length <= 9) return [label]
  const spaces = [...label.matchAll(/ /g)].map((m) => m.index).filter((i) => label[i + 1] !== '/' && label[i - 1] !== '/')
  if (!spaces.length) return [label]
  const middle = label.length / 2
  const at = spaces.reduce((best, i) => (Math.abs(i - middle) < Math.abs(best - middle) ? i : best))
  return [label.slice(0, at), label.slice(at + 1)]
}

const axes = computed(() =>
  props.dimensions.map((d, i) => {
    const end = point(i, 100)
    const label = point(i, 114)
    const dx = label.x - CX
    const lines = wrap(d.label, Math.abs(dx) >= 1)
    return {
      ...d,
      end,
      lines,
      x: label.x,
      y: label.y + (label.y < CY - RADIUS ? -(lines.length - 1) * 15 : label.y > CY + RADIUS ? 10 : -(lines.length - 1) * 7 + 4),
      anchor: Math.abs(dx) < 1 ? 'middle' : dx > 0 ? 'start' : 'end',
      currentPoint: point(i, d.current),
      targetPoint: point(i, d.target)
    }
  })
)

const tip = computed(() => axes.value.find((a) => a.key === active.value) || null)
const summary = computed(() =>
  `${props.title}技能雷達圖。` + props.dimensions.map((d) => `${d.label}：目前 ${d.current}，目標 ${d.target}`).join('；')
)
</script>

<template>
  <figure class="relative mx-auto w-full max-w-[520px]">
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" class="h-auto w-full overflow-visible" role="img" :aria-label="summary">
      <!-- 刻度環（點連成的）與軸線 -->
      <polygon v-for="r in RINGS" :key="r" :points="polygon(() => r)" fill="none" stroke="var(--color-line-strong)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 7" />
      <line v-for="a in axes" :key="a.key" :x1="CX" :y1="CY" :x2="a.end.x" :y2="a.end.y" stroke="var(--color-line)" stroke-width="1" />

      <!-- 目標（虛線）與目前（實線填色） -->
      <polygon :points="polygon((d) => d.target)" fill="none" stroke="var(--color-mute)" stroke-width="2" stroke-dasharray="5 5" stroke-linejoin="round" />
      <polygon data-series="current" :points="polygon((d, i) => shown[i] ?? 0)" :fill="color" fill-opacity="0.2" :stroke="color" stroke-width="2" stroke-linejoin="round" />

      <text v-for="r in [50, 100]" :key="'t' + r" :x="CX + 6" :y="point(0, r).y + 13" font-size="11" fill="var(--color-mute)">{{ r }}</text>

      <!-- 技能名稱 -->
      <text v-for="a in axes" :key="'l' + a.key" :x="a.x" :y="a.y" :text-anchor="a.anchor" class="text-[13.5px] max-sm:text-[16px]" font-weight="600" :fill="active === a.key ? 'var(--color-ink)' : 'var(--color-body)'">
        <tspan v-for="(line, li) in a.lines" :key="li" :x="a.x" :dy="li ? '1.2em' : 0">{{ line }}</tspan>
      </text>

      <!-- 資料點；感應範圍比點大，方便滑鼠與手指操作 -->
      <g v-for="(a, i) in axes" :key="'p' + a.key" @mouseenter="active = a.key" @mouseleave="active = null" @click="active = a.key">
        <circle v-if="active === a.key" :cx="a.targetPoint.x" :cy="a.targetPoint.y" r="5" fill="var(--color-mute)" stroke="#fff" stroke-width="2" />
        <circle :cx="point(i, shown[i] ?? 0).x" :cy="point(i, shown[i] ?? 0).y" :r="active === a.key ? 9 : 6.5" :fill="color" stroke="#fff" stroke-width="2.5" class="transition-[r] duration-200" />
        <line :x1="CX + (a.end.x - CX) * 0.15" :y1="CY + (a.end.y - CY) * 0.15" :x2="a.end.x" :y2="a.end.y" stroke="transparent" stroke-width="30" />
      </g>
    </svg>

    <div v-if="tip" class="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-[14px] bg-ink px-4 py-2.5 text-[13px] text-white shadow-lg" :style="{ left: `${(tip.currentPoint.x / WIDTH) * 100}%`, top: `calc(${(tip.currentPoint.y / HEIGHT) * 100}% + 14px)` }">
      <p class="font-display text-[15px]">{{ tip.label }}</p>
      <p class="mt-0.5">目前 {{ tip.current }}・目標 {{ tip.target }}・{{ tip.gap ? `還差 ${tip.gap}` : '已達標' }}</p>
    </div>

    <figcaption class="mt-2 flex items-center justify-center gap-6 text-[14px] text-body">
      <span class="flex items-center gap-2"><span class="grid w-7 place-items-center"><span class="col-start-1 row-start-1 h-0.5 w-full" :style="{ backgroundColor: color }"></span><span class="col-start-1 row-start-1 size-2.5 rounded-full" :style="{ backgroundColor: color }"></span></span>目前分數</span>
      <span class="flex items-center gap-2"><span class="w-7 border-t-2 border-dashed border-mute"></span>目標分數</span>
    </figcaption>
  </figure>
</template>
