<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { calm } from '../../utils/motion.js'

/**
 * 首頁主視覺：三個階段的角色站在同一個轉盤上。
 * 換階段時轉盤會轉過去，也可以直接用手撥；滑鼠移動時各層有不同的位移，看起來有深度。
 */
const props = defineProps({
  /** [{ id, label, color, tint }] */
  stages: { type: Array, required: true },
  features: { type: Array, required: true }
})
const current = defineModel('current', { type: Number, required: true })

const still = calm()
const STEP = 360 / props.stages.length
/* 面對觀眾的角度；一進來先轉半圈才停下 */
const angle = ref(still ? -current.value * STEP : -current.value * STEP - 200)
const target = ref(-current.value * STEP)
const lean = ref({ x: 0, y: 0 })
let leanTo = { x: 0, y: 0 }
let speed = 0
let frame = 0
let last = 0

function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.032)
  last = now
  if (!grab) {
    speed += ((target.value - angle.value) * 58 - speed * 11.5) * dt
    angle.value += speed * dt
  }
  const { x, y } = lean.value
  lean.value = { x: x + (leanTo.x - x) * 0.09, y: y + (leanTo.y - y) * 0.09 }
  const still = !grab && Math.abs(target.value - angle.value) < 0.05 && Math.abs(speed) < 0.2 && Math.abs(leanTo.x - lean.value.x) + Math.abs(leanTo.y - lean.value.y) < 0.004
  if (still) { angle.value = target.value; speed = 0; frame = 0 } else frame = requestAnimationFrame(tick)
}
function wake() {
  if (still) { angle.value = target.value; return }
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick) }
}
onMounted(wake)
onBeforeUnmount(() => cancelAnimationFrame(frame))

/* 走最近的方向轉過去 */
function aim(index) {
  const to = -index * STEP
  target.value = to + Math.round((angle.value - to) / 360) * 360
  wake()
}
watch(current, aim)

/* 直接撥動轉盤 */
let grab = null
const dragging = ref(false)
function down(e) {
  if (e.button) return
  grab = { x: e.clientX, from: angle.value, moved: false }
}
function move(e) {
  if (e.pointerType === 'mouse') {
    const box = e.currentTarget.getBoundingClientRect()
    leanTo = { x: (e.clientX - box.left) / box.width * 2 - 1, y: (e.clientY - box.top) / box.height * 2 - 1 }
    wake()
  }
  if (!grab) return
  const dx = e.clientX - grab.x
  if (!grab.moved && Math.abs(dx) < 6) return
  if (!grab.moved) { grab.moved = true; dragging.value = true; e.currentTarget.setPointerCapture(e.pointerId) }
  angle.value = grab.from + dx * 0.32
  wake()
}
function up() {
  if (!grab) return
  const { moved, from } = grab
  grab = null
  if (!moved) return
  setTimeout(() => { dragging.value = false })
  /* 撥超過四分之一格就換下一個 */
  const turned = (angle.value - from) / STEP
  const steps = Math.abs(turned) < 0.18 ? 0 : Math.sign(turned) * Math.max(1, Math.round(Math.abs(turned)))
  const n = props.stages.length
  const next = ((current.value - steps) % n + n) % n
  if (next === current.value) aim(next)
  else current.value = next
}
function leave() {
  leanTo = { x: 0, y: 0 }
  wake()
}

const rad = (deg) => deg * Math.PI / 180
const actors = computed(() => props.stages.map((s, i) => {
  const a = rad(angle.value + i * STEP)
  const depth = (Math.cos(a) + 1) / 2
  const x = Math.sin(a) * 44, y = (1 - depth) * -19, size = 0.4 + depth * 0.6
  return {
    ...s, i, front: depth > 0.92,
    style: {
      transform: `translate(${x}%, ${y}%) scale(${size})`,
      zIndex: Math.round(depth * 20),
      opacity: 0.35 + Math.min(1, depth * 1.6) * 0.65
    },
    /* 後面的場景是半透明的：軌道經過背後時要淡出，點才不會印在角色身上 */
    gap: depth < 0.625 && `translate(${50 + x} ${78 + y}) scale(${size})`
  }
}))
const shift = (px) => ({ transform: `translate(${lean.value.x * -px}px, ${lean.value.y * -px * 0.6}px)` })

const base = `${import.meta.env.BASE_URL}hero/`
const set = (name) => `${base}${name}-s.webp 600w, ${base}${name}.webp 1040w`
const SIZES = '(min-width: 1024px) 620px, 90vw'
/* 功能標籤貼著前面的角色，三個位置固定 */
const spots = ['left-[3%] top-[19%]', 'right-[2%] top-[15%]', 'right-[4%] bottom-[11%]']
</script>

<template>
  <div class="relative isolate aspect-square w-full touch-pan-y select-none" :class="dragging ? 'cursor-grabbing' : 'cursor-grab'"
    @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @pointerleave="leave" @dragstart.prevent>
    <!-- 大圓：換階段時從轉盤中心漲開 -->
    <div class="absolute inset-[7%]" :style="shift(-8)">
      <TransitionGroup name="flood"><span v-for="s in [stages[current]]" :key="s.id" class="absolute inset-0 rounded-full" :style="{ background: s.tint }"></span></TransitionGroup>
    </div>
    <!-- 轉盤的軌道：由一個個點連成 -->
    <svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" aria-hidden="true">
      <radialGradient id="orbit-fade"><stop offset="0.9" /><stop offset="1" stop-opacity="0" /></radialGradient>
      <mask id="orbit-gap" maskUnits="userSpaceOnUse" x="-10" y="0" width="120" height="100">
        <rect x="-10" width="120" height="100" fill="#fff" />
        <!-- 上面是人物，下面是底盤 -->
        <template v-for="s in actors" :key="s.id"><g v-if="s.gap" :transform="s.gap" fill="url(#orbit-fade)"><ellipse cy="-20" rx="34" ry="29" /><ellipse cy="3.5" rx="34" ry="14" /></g></template>
      </mask>
      <ellipse mask="url(#orbit-gap)" cx="50" cy="64" rx="49" ry="13" fill="none" :stroke="stages[current].color" stroke-width="0.9" stroke-linecap="round" stroke-dasharray="0 3.1" :stroke-dashoffset="-angle * 0.42" class="opacity-45 transition-[stroke] duration-500" />
    </svg>

    <button v-for="s in actors" :key="s.id" type="button" tabindex="-1" :aria-hidden="!s.front || undefined" class="absolute inset-0 origin-[50%_78%] outline-none will-change-transform" :class="s.front ? 'pointer-events-none' : 'cursor-pointer'" :style="s.style" :aria-label="s.label" @click="!dragging && (current = s.i)">
      <img :src="`${base}${s.id}-base.webp`" :srcset="set(`${s.id}-base`)" :sizes="SIZES" alt="" width="1040" height="1040" :fetchpriority="s.i === current ? 'high' : 'low'" draggable="false" class="absolute inset-0 size-full" :style="shift(7)" />
      <span v-for="(f, k) in ['f1', 'f2']" :key="f" class="absolute inset-0" :style="shift(20 + k * 14)">
        <img :src="`${base}${s.id}-${f}.webp`" :srcset="set(`${s.id}-${f}`)" :sizes="SIZES" alt="" width="1040" height="1040" fetchpriority="low" draggable="false" class="float size-full" :style="{ animationDuration: `${4.2 + k * 1.3}s`, animationDelay: `${-k * 1.7 - s.i}s` }" />
      </span>
    </button>

    <!-- 這個階段能得到什麼 -->
    <TransitionGroup name="chip" appear>
      <span v-for="(f, i) in features" :key="f" class="pointer-events-none absolute z-30 max-lg:hidden" :class="spots[i]" :style="{ transitionDelay: `${220 + i * 110}ms` }">
        <span class="flex items-center gap-2 rounded-full bg-white py-2 pl-2 pr-4 font-display text-[14px] text-ink shadow-lg" :style="shift(30)">
          <span class="grid size-6 place-items-center rounded-full text-[12px] text-white" :style="{ background: stages[current].color }"><AppIcon name="check" /></span>{{ f }}
        </span>
      </span>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.float { animation: bob 5s ease-in-out infinite; }

.flood-enter-active { transition: transform 0.85s var(--ease-out); }
.flood-enter-from { transform: scale(0.18); }
.flood-leave-active { transition: opacity 0.4s ease 0.5s; }
.flood-leave-to { opacity: 0; }

.chip-enter-active { transition: opacity 0.3s ease, scale 0.5s var(--ease-spring); }
.chip-enter-from { opacity: 0; scale: 0.6; }
.chip-leave-active { transition: opacity 0.12s ease; transition-delay: 0s !important; }
.chip-leave-to { opacity: 0; }
</style>
