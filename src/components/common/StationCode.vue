<script setup>
import { computed } from 'vue'
import { getStation } from '../../data/learningPaths.js'

/* 站碼牌：看顏色知道領域，看數字知道在路線上的第幾站 */
const props = defineProps({ courseId: { type: Number, required: true } })
const station = computed(() => getStation(props.courseId))
</script>

<template>
  <span class="inline-block shrink-0 rounded-[6px] px-2 py-0.5 font-title text-note font-bold tabular-nums text-white" :style="{ background: station.color }"
    :title="`${station.line.label}路線第 ${Number(station.code.slice(1))} 站`">{{ station.code }}</span>
</template>
