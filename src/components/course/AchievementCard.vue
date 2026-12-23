<script setup>
defineProps({
  badge: { type: String, default: '' },
  description: { type: String, default: '' },
  reward: { type: String, default: '' },
  progress: { type: Number, default: 0 },
  hint: { type: String, default: '' }
})
</script>

<template>
  <section class="panel">
    <p class="text-note text-ink-3">快要解鎖的成就</p>
    <h2 class="panel-title mt-0.5">{{ badge }}</h2>
    <p class="mt-1 text-ink-2">{{ description }}，就能獲得{{ reward }}。</p>
    <div class="bar mt-4"><span :style="{ width: progress + '%' }"></span></div>
    <p class="mt-2 text-note text-ink-3">{{ hint }}</p>
  </section>
</template>
