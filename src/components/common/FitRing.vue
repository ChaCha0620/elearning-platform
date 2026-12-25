<script setup>
import { computed } from 'vue'
import { verdicts } from '../../utils/fit.js'

/** 適配度：圓環加數字，顏色和 utils/fit.js 的評語一致 */
const props = defineProps({ percent: { type: Number, required: true }, size: { type: Number, default: 48 } })
const color = computed(() => verdicts.find((v) => props.percent >= v.min).color)
const LENGTH = 2 * Math.PI * 20
</script>

<template>
  <span class="relative grid shrink-0 place-items-center font-display text-ink" :style="{ width: size + 'px', height: size + 'px', fontSize: Math.max(12, size * 0.29) + 'px' }" role="img" :aria-label="`適配度 ${percent}%`">
    <svg viewBox="0 0 48 48" class="absolute inset-0 size-full -rotate-90" aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill="none" stroke="var(--color-track)" stroke-width="5" />
      <circle cx="24" cy="24" r="20" fill="none" :stroke="color" stroke-width="5" stroke-linecap="round" :stroke-dasharray="LENGTH" :stroke-dashoffset="LENGTH * (1 - percent / 100)" class="transition-[stroke-dashoffset,stroke] duration-700 ease-(--ease-out)" />
    </svg>
    <span aria-hidden="true">{{ percent }}</span>
  </span>
</template>
