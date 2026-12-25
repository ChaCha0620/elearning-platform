<script setup>
/** 領域的 3D 圖示（public/art/d-*.webp），放在領域自己的淡色底上最清楚 */
defineProps({ domain: { type: String, required: true } })
const files = { frontendDev: 'frontend', backendDev: 'backend', dataScience: 'data', uiuxDesign: 'uiux', graphicDesign: 'graphic', productStrategy: 'product' }
const base = `${import.meta.env.BASE_URL}art/`
</script>

<template>
  <img :src="`${base}d-${files[domain]}.webp`" alt="" width="320" height="320" loading="lazy" decoding="async" draggable="false" />
</template>
