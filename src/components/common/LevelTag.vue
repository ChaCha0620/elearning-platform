<script setup>
import { computed } from 'vue'
import LevelDots from './LevelDots.vue'
import { levelOf } from '../../data/courses.js'

const props = defineProps({ level: { type: String, required: true } })
const info = computed(() => levelOf(props.level))
</script>

<template>
  <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 font-display text-[13px] leading-none text-ink" :title="info.desc"><LevelDots :level="level" class="text-brand" />{{ level }}</span>
</template>
