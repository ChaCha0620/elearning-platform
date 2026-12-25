<script setup>
import { computed } from 'vue'

/** 能力條：實心是目前分數、斜紋是上完課後會增加的部分、直線是目標 */
const props = defineProps({
  current: { type: Number, required: true },
  target: { type: Number, required: true },
  after: { type: Number, default: 0 },
  label: { type: String, default: '' },
  color: { type: String, default: '#3672B5' }
})
const text = computed(() => `${props.label} 目前 ${props.current} 分，目標 ${props.target} 分${props.after > props.current ? `，上完課約 ${props.after} 分` : ''}`)
</script>

<template>
  <div role="img" :aria-label="text" class="relative h-3 rounded-full bg-sunken">
    <span v-if="after > current" class="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-(--ease-out)" :style="{ width: after + '%', background: `repeating-linear-gradient(135deg, ${color} 0 3px, ${color}55 3px 6px)` }"></span>
    <span class="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-(--ease-out)" :style="{ width: current + '%', background: color }"></span>
    <span class="absolute -inset-y-1 w-1 rounded-full bg-ink ring-2 ring-white" :style="{ left: `calc(${target}% - 2px)` }"></span>
  </div>
</template>
