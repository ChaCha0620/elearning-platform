<script setup>
/* 做到第幾步：一條線、幾個站，黃色是現在這一站 */
defineProps({ total: { type: Number, required: true }, current: { type: Number, required: true } })
</script>

<template>
  <div class="steps" role="progressbar" aria-valuemin="1" :aria-valuemax="total" :aria-valuenow="current + 1" :aria-label="`第 ${current + 1} 步，共 ${total} 步`">
    <span v-for="i in total" :key="i" :class="{ done: i - 1 < current, now: i - 1 === current }"></span>
  </div>
</template>

<style scoped>
.steps { display: flex; height: 16px; align-items: center; }
.steps span { position: relative; flex: 1; height: 16px; }
.steps span:last-child { flex: 0 0 16px; }
.steps span::before { content: ''; position: absolute; left: 8px; right: -8px; top: 6px; height: 4px; background: var(--color-line); transition: background-color .2s; }
.steps span:last-child::before { display: none; }
.steps span::after { content: ''; position: absolute; left: 0; top: 0; width: 16px; height: 16px; border: 4px solid var(--color-line); border-radius: 50%; background: #fff; transition: border-color .2s, background-color .2s; }
.steps .done::before { background: var(--color-ink); }
.steps .done::after { border-color: var(--color-ink); background: var(--color-ink); }
.steps .now::after { border-color: var(--color-ink); background: var(--color-sun); }
</style>
