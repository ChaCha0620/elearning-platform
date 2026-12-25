<script setup>
import { onBeforeUnmount, ref } from 'vue'
import CatArt from './CatArt.vue'

/** 啵啵貓：戳一下，嘴巴張開一次，旁邊數次數（只是好玩，不會存） */
const open = ref(undefined)
const count = ref(0)
let timer
function pop() {
  open.value = true
  count.value++
  clearTimeout(timer)
  timer = setTimeout(() => { open.value = false }, 130)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button type="button" aria-label="戳一下貓" class="poke cursor-pointer select-none rounded-[40px]" @click="pop">
    <CatArt pose="pop" :open="open" class="w-full" />
    <span v-if="count" :key="count" role="status" class="tally">啵 ×{{ count }}</span>
  </button>
</template>

<style scoped>
.tally { position: absolute; left: 0; top: 14%; padding: 9px 14px; border-radius: 18px 18px 4px 18px; background: #fff; box-shadow: var(--shadow-lg); color: var(--color-ink); font-family: var(--font-display); font-size: 17px; line-height: 1.2; animation: tally 0.32s var(--ease-spring); }
@keyframes tally { from { transform: scale(0.7); } }
/* 貓很小的時候，次數放到下巴下面才不會擋到臉 */
.poke { container-type: inline-size; }
@container (max-width: 200px) { .tally { left: 50%; top: auto; bottom: -6px; translate: -50% 0; padding: 7px 12px; border-radius: 99px; font-size: 15px; white-space: nowrap; } }
</style>
