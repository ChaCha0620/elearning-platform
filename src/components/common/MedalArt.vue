<script setup>
/** 成就勳章（public/art/m1–m12，順序同 data/achievements.js）；還沒解鎖時是灰色 */
defineProps({ index: { type: Number, required: true }, locked: { type: Boolean, default: false } })
const base = `${import.meta.env.BASE_URL}art/`
</script>

<template>
  <img :src="`${base}m${index}.webp`" alt="" width="320" height="320" loading="lazy" decoding="async" draggable="false" class="transition-[filter,opacity] duration-500" :class="locked && 'opacity-60 grayscale-[0.85]'" />
</template>
