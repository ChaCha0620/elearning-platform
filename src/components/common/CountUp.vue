<script setup>
import { onMounted, ref } from 'vue'

/** 整數從 0 數上去；螢幕閱讀器直接念出結果 */
defineProps({ value: { type: Number, required: true } })
const on = ref(false)
onMounted(() => setTimeout(() => { on.value = true }, 250))
</script>

<template>
  <span class="count" :style="{ '--n': on ? value : 0 }"><span class="sr-only">{{ value }}</span></span>
</template>

<style>
@property --n {
  syntax: '<integer>';
  initial-value: 0;
  inherits: false;
}

.count {
  counter-reset: n var(--n);
  font-variant-numeric: tabular-nums;
  transition: --n 1.3s var(--ease-out);
}

.count::after {
  content: counter(n);
}
</style>
