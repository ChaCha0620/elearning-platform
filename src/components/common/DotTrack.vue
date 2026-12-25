<script setup>
import { computed } from 'vue'

/**
 * 學習進度：一章是一個點，上完的點會連成一條線。
 * groups 是每個單元的 { total, done }；cat 為真時，禮貌貓坐在目前那一章上面。
 */
const props = defineProps({
  groups: { type: Array, required: true },
  color: { type: String, default: 'var(--color-brand)' },
  /* 還沒上的點；放在有顏色的底上時換深一點 */
  off: { type: String, default: 'var(--color-track)' },
  cat: { type: Boolean, default: false },
  size: { type: Number, default: 12 }
})
const base = `${import.meta.env.BASE_URL}art/`
const total = computed(() => props.groups.reduce((n, g) => n + g.total, 0))
const done = computed(() => props.groups.reduce((n, g) => n + g.done, 0))
/* 目前那一章：第一個還沒上完的 */
const current = computed(() => {
  const at = props.groups.findIndex((g) => g.done < g.total)
  return at < 0 ? null : { group: at, dot: props.groups[at].done }
})
const isCurrent = (g, i) => current.value?.group === g && current.value.dot === i
</script>

<template>
  <div class="flex gap-1.5" role="progressbar" :aria-valuenow="Math.round((done / total) * 100)" aria-valuemin="0" aria-valuemax="100" :aria-valuetext="`共 ${total} 章，完成 ${done} 章`" :style="{ '--dot': size + 'px', '--on': color, '--off': off }">
    <span v-for="(g, gi) in groups" :key="gi" class="relative flex min-w-0" :style="{ flex: `${g.total} 1 0` }">
      <span v-if="g.done" class="line" :style="{ width: (g.done / g.total) * 100 + '%' }"></span>
      <span v-for="i in g.total" :key="i" class="cell" :class="{ on: i <= g.done, now: isCurrent(gi, i - 1) }">
        <img v-if="cat && isCurrent(gi, i - 1)" :src="`${base}k-polite-peek.webp`" alt="" class="cat" draggable="false" />
      </span>
    </span>
  </div>
</template>

<style scoped>
.line { position: absolute; left: 0; top: 50%; height: var(--dot); translate: 0 -50%; border-radius: 99px; background: var(--on); transition: width 0.9s var(--ease-out); }
.cell { position: relative; display: grid; flex: 1 1 0; min-width: 0; height: calc(var(--dot) * 1.7); place-items: center; }
.cell::before { content: ''; width: min(var(--dot) * 0.62, 70%); aspect-ratio: 1; border-radius: 99px; background: var(--off); transition: background-color 0.4s; }
.cell.on::before { width: min(var(--dot) * 0.36, 50%); background: rgb(255 255 255 / 0.9); }
.cell.now::before { width: calc(var(--dot) * 1.05); max-width: none; background: #fff; box-shadow: 0 0 0 calc(var(--dot) * 0.3) var(--on); }
.cat { position: absolute; bottom: calc(50% + var(--dot) * 0.5); left: 50%; width: 52px; max-width: none; translate: -50% 0; animation: hop 0.7s var(--ease-spring) both; }
@keyframes hop { from { transform: translateY(18px) scale(0.7); opacity: 0; } }
</style>
