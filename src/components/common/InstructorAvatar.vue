<script setup>
import { computed } from 'vue'
import { getInstructor, instructors } from '../../data/instructors.js'

/** 示範講師的 3D 頭像（public/art/t1–t9，順序同 data/instructors.js） */
const props = defineProps({ name: { type: String, required: true } })
const src = computed(() => `${import.meta.env.BASE_URL}art/t${Object.keys(instructors).indexOf(props.name) + 1}.webp`)
const tint = computed(() => `color-mix(in srgb, ${getInstructor(props.name).color} 24%, white)`)
</script>

<template>
  <span class="inline-block shrink-0 overflow-hidden rounded-full" :style="{ background: tint }"><img :src="src" alt="" width="320" height="320" loading="lazy" decoding="async" class="size-full scale-110 object-cover" draggable="false" /></span>
</template>
