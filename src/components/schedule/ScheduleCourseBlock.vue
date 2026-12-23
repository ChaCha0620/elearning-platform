<script setup>
import { getStation } from '../../data/learningPaths.js'

defineProps({
  courseId: { type: Number, required: true },
  title: { type: String, default: '' },
  chapter: { type: String, default: '' },
  timeRange: { type: String, default: '' },
  /** 這格排的章節是否都已完成 */
  done: { type: Boolean, default: false }
})
</script>

<template>
  <button type="button" :aria-label="`${timeRange} ${title} ${chapter}${done ? '（已完成）' : ''}`" :title="`${timeRange} ${title} ${chapter}`"
    class="absolute overflow-hidden rounded-lg border-2 border-white px-2.5 py-1.5 text-left text-note leading-[1.45]"
    :class="done ? 'text-ink' : 'text-white'" :style="{ background: done ? `color-mix(in srgb, ${getStation(courseId).color} 18%, #fff)` : getStation(courseId).color }">
    <b class="block font-title"><i v-if="done" class="fa-solid fa-check mr-1"></i>{{ getStation(courseId).code }}</b>
    <span class="line-clamp-3 leading-[1.4]">{{ chapter }}</span>
  </button>
</template>
