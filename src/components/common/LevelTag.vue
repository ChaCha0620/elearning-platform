<script setup>
import { computed } from 'vue'
import { levelOf } from '../../data/courses.js'

const props = defineProps({ level: { type: String, required: true } })
const info = computed(() => levelOf(props.level))
</script>

<template>
  <span class="inline-block shrink-0 rounded border bg-white px-2 py-1 text-[11px] font-bold leading-none"
    :style="{ color: info.color, borderColor: info.color + '40' }" :title="info.desc">{{ level }}</span>
</template>
