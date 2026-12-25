<script setup>
/** 白貓的各種狀態（public/art/k-*.webp）：box 還沒有內容、sleep 沒有筆記、search 找不到、cheer 完成、gift 獎勵、lost 找不到頁面、draw 開始、plan 排課、bag 購物 */
defineProps({ pose: { type: String, required: true } })
const base = `${import.meta.env.BASE_URL}art/`
</script>

<template>
  <img :src="`${base}k-${pose}.webp`" alt="" width="640" :height="pose === 'peek' ? 555 : 640" loading="lazy" decoding="async" draggable="false" />
</template>
