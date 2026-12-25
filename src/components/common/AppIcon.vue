<script setup>
import { computed } from 'vue'
import { icons } from '../../assets/icons.js'

/** 全站唯一的圖示元件，大小跟著文字走。名稱見 tools/icons/build.mjs；有 label 時會念出來，沒有就只是裝飾 */
const props = defineProps({ name: { type: String, required: true }, label: { type: String, default: '' } })

const shapes = computed(() => icons[props.name] || [])
/* 品牌標誌的畫布是 24，其他圖示是 256 */
const box = computed(() => (props.name.startsWith('brand-') ? '-2 -2 28 28' : '0 0 256 256'))
if (import.meta.env.DEV && !icons[props.name]) console.warn(`沒有「${props.name}」這個圖示，請加進 tools/icons/build.mjs`)
</script>

<template>
  <svg class="icon" :viewBox="box" fill="currentColor" :role="label ? 'img' : undefined" :aria-label="label || undefined" :aria-hidden="label ? undefined : true">
    <path v-for="([d, o], i) in shapes" :key="i" :d="d" :opacity="o" />
  </svg>
</template>
