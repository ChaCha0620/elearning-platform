<script setup>
import CatArt from './CatArt.vue'

/** AI 還在寫：打字貓說明正在做什麼，幾條線先把文字的位置留好。給螢幕報讀器的狀態在 AiNote.vue */
defineProps({
  /* 一句話分成幾段，換行時不會把詞拆開；沒有這句話時只有線 */
  message: { type: Array, default: () => [] },
  lines: { type: Number, default: 3 }
})
</script>

<template>
  <div aria-hidden="true">
    <div v-if="message.length" class="mb-3 flex items-center gap-3">
      <CatArt pose="type" class="-my-2 w-[84px] shrink-0" />
      <p class="font-display text-[16px] leading-[1.5] text-ink"><span v-for="part in message" :key="part" class="inline-block">{{ part }}</span></p>
    </div>
    <span v-for="n in lines" :key="n" class="line" :style="{ width: n === lines ? '58%' : `${100 - ((n * 7) % 12)}%`, animationDelay: `${n * 160}ms` }"></span>
  </div>
</template>

<style scoped>
.line { display: block; height: 13px; border-radius: 99px; background: rgb(16 35 61 / 0.11); animation: wait 1.3s ease-in-out infinite alternate; }
.line + .line { margin-top: 15px; }
@keyframes wait { from { opacity: 0.45; } }
</style>
