<script setup>
import { computed, ref } from 'vue'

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
  props.dimensions.map((d, i) => { const p = point(i, valueOf(d)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}` }).join(' ')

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
  <figure class="relative mx-auto w-full max-w-[500px]">
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" class="h-auto w-full overflow-visible" role="img" :aria-label="summary">
      <!-- 刻度環與軸線 -->
      <polygon v-for="r in RINGS" :key="r" :points="polygon(() => r)" fill="none" stroke="#E5E7EB" stroke-width="1" />
      <line v-for="a in axes" :key="a.key" :x1="CX" :y1="CY" :x2="a.end.x" :y2="a.end.y" stroke="#E5E7EB" stroke-width="1" />

      <!-- 目標（虛線）與目前（實線填色） -->
      <polygon :points="polygon((d) => d.target)" fill="none" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4"
        stroke-linejoin="round" />
      <polygon data-series="current" :points="polygon((d) => d.current)" :fill="color" fill-opacity="0.18"
        :stroke="color" stroke-width="2" stroke-linejoin="round" />

      <text v-for="r in [50, 100]" :key="'t' + r" :x="CX + 5" :y="point(0, r).y + 11" font-size="10" fill="#64748B">{{ r }}</text>

      <!-- 技能名稱 -->
      <text v-for="a in axes" :key="'l' + a.key" :x="a.x" :y="a.y" :text-anchor="a.anchor" class="text-[12px] max-sm:text-[15px]"
        font-weight="600" :fill="active === a.key ? '#111' : '#444'">
        <tspan v-for="(line, li) in a.lines" :key="li" :x="a.x" :dy="li ? '1.2em' : 0">{{ line }}</tspan>
      </text>

      <!-- 資料點；感應範圍比點大，方便滑鼠與手指操作 -->
      <g v-for="a in axes" :key="'p' + a.key" @mouseenter="active = a.key" @mouseleave="active = null"
        @click="active = a.key">
        <circle v-if="active === a.key" :cx="a.targetPoint.x" :cy="a.targetPoint.y" r="4" fill="#64748B" stroke="#fff"
          stroke-width="2" />
        <circle :cx="a.currentPoint.x" :cy="a.currentPoint.y" :r="active === a.key ? 6 : 4.5" :fill="color"
          stroke="#fff" stroke-width="2" />
        <line :x1="CX + (a.end.x - CX) * 0.15" :y1="CY + (a.end.y - CY) * 0.15" :x2="a.end.x" :y2="a.end.y"
          stroke="transparent" stroke-width="28" />
      </g>
    </svg>

    <div v-if="tip"
      class="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0F172A] px-3 py-2 text-xs text-white shadow-lg"
      :style="{ left: `${(tip.currentPoint.x / WIDTH) * 100}%`, top: `calc(${(tip.currentPoint.y / HEIGHT) * 100}% + 12px)` }">
      <p class="font-bold">{{ tip.label }}</p>
      <p class="mt-0.5 text-white/80">目前 {{ tip.current }}・目標 {{ tip.target }}・{{ tip.gap ? `還差 ${tip.gap}` : '已達標' }}</p>
    </div>

    <figcaption class="mt-1 flex items-center justify-center gap-5 text-xs text-[#555]">
      <span class="flex items-center gap-1.5">
        <span class="h-0.5 w-5" :style="{ backgroundColor: color }"></span>目前分數
      </span>
      <span class="flex items-center gap-1.5">
        <span class="w-5 border-t-2 border-dashed border-[#64748B]"></span>目標分數
      </span>
    </figcaption>
  </figure>
</template>
