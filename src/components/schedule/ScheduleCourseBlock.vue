<script setup>
defineProps({
  title: { type: String, required: true },
  chapter: { type: String, required: true },
  timeRange: { type: String, required: true },
  color: { type: String, required: true },
  /** 這格排的章節是否都已完成 */
  done: { type: Boolean, default: false }
})
</script>

<template>
  <button type="button" :title="`${title}：${chapter}`"
    class="group absolute overflow-hidden rounded-lg py-2 pl-3 pr-2 text-left text-white shadow-[0_2px_8px_rgba(27,58,92,0.15)] transition-all duration-200 hover:z-10 hover:-translate-y-0.5 hover:shadow-md"
    :style="{ backgroundColor: color }">
    <span class="absolute inset-y-0 left-0 w-[3px] bg-white/35"></span>
    <span class="block truncate text-[12px] font-bold leading-[17px]"><i v-if="done" class="fa-solid fa-circle-check mr-1" role="img" aria-label="已完成"></i>{{ title }}</span>
    <span class="block truncate text-[11px] leading-[17px] text-white/85">{{ chapter }}</span>
    <span class="block text-[11px] leading-[17px] text-white/85">{{ timeRange }}</span>
  </button>
</template>
