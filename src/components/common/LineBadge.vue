<script setup>
/* 路線代號：F 前端、B 後端、D 資料、U UI/UX、G 平面、P 產品 */
defineProps({ line: { type: Object, required: true }, size: { type: Number, default: 32 } })
</script>

<template>
  <span class="grid shrink-0 place-items-center rounded-full font-title font-bold text-white" aria-hidden="true"
    :style="{ background: line.color, width: size + 'px', height: size + 'px', fontSize: size * 0.5 + 'px' }">{{ line.code }}</span>
</template>
