<script setup>
defineProps({
  title: { type: String, default: '' },
  chapter: { type: String, default: '' },
  timeRange: { type: String, default: '' },
  color: { type: String, default: '#1B3A5C' },
  /** 這格排的章節是否都已完成 */
  done: { type: Boolean, default: false }
})
</script>

<template>
  <button type="button" :aria-label="`${timeRange} ${title} ${chapter}`" :title="`${timeRange} ${title} ${chapter}`"
    class="absolute text-left border-2 border-white cursor-pointer overflow-hidden rounded-[10px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
    :class="{ 'opacity-60': done }" :style="{ backgroundColor: color }">
    <div class="flex h-full flex-col gap-0.5 px-2.5 py-2">
      <span class="truncate text-[12px] font-bold leading-[18px] text-white"><i v-if="done" class="fa-solid fa-circle-check mr-1"></i>{{ title }}</span>
      <span class="line-clamp-2 text-[11px] leading-[15px] text-white/85">{{ chapter }}</span>
    </div>
  </button>
</template>
