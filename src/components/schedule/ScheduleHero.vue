<script setup>
defineProps({
  weekLabel: { type: String, default: '' },
  description: { type: String, default: '' },
  hasSchedule: { type: Boolean, default: false }
})
const emit = defineEmits(['plan'])
</script>

<template>
  <header class="flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <h1 class="page-title">我的課表</h1>
      <p class="page-desc">{{ hasSchedule ? `${weekLabel}・${description}` : '選好有空的時段，剩下的章節會自動排進每一週。' }}</p>
    </div>
    <button v-if="hasSchedule" type="button" class="btn" @click="emit('plan')"><i class="fa-regular fa-clock"></i>調整課表</button>
  </header>
</template>
