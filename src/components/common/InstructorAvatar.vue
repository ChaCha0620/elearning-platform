<script setup>
import { computed } from 'vue'
import { getInstructor, instructorPhoto } from '../../data/instructors.js'

/** 示範講師的大頭照；去背照片放在講師自己的底色上 */
const props = defineProps({ name: { type: String, required: true } })
const tint = computed(() => `color-mix(in srgb, ${getInstructor(props.name).color} 26%, white)`)
</script>

<template>
  <span class="inline-block shrink-0 overflow-hidden rounded-full" :style="{ background: tint }"><img :src="instructorPhoto(name, true)" alt="" width="240" height="240" loading="lazy" decoding="async" class="size-full object-cover" draggable="false" /></span>
</template>
