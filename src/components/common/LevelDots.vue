<script setup>
import { levelRank, levels } from '../../data/courses.js'

/** 程度：基礎一點、進階兩點、實戰三點 */
defineProps({ level: { type: String, required: true } })
</script>

<template>
  <span class="inline-flex items-center gap-[3px]" aria-hidden="true">
    <span v-for="(l, i) in levels" :key="l.name" class="size-[7px] rounded-full" :class="i <= levelRank(level) ? 'bg-current' : 'bg-current opacity-25'"></span>
  </span>
</template>
