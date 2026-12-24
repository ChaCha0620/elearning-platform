<script setup>
/** 大綱裡的一列。status：done 已完成、current 目前進度、preview 免費試看、locked 還沒解鎖 */
defineProps({
  lesson: { type: Object, required: true },
  /* 說明為什麼還不能看，避免只看到灰色 */
  lockReason: { type: String, default: '' }
})
const emit = defineEmits(['select'])

const iconBox = { done: 'bg-[#D4EFE1] text-[#1A5C3A]', current: 'text-[#1B3A5C]', preview: 'bg-[#E3EDFB] text-[#2563EB]', locked: 'bg-[#F0F2F5] text-[#A0A6AF]' }
</script>

<template>
  <button type="button" :disabled="lesson.status === 'locked'" :title="lesson.status === 'locked' ? lockReason : ''"
    class="flex w-full items-center gap-3 rounded-[10px] px-3 py-[10px] text-left transition-all duration-200 disabled:cursor-not-allowed"
    :class="lesson.status === 'current' ? 'bg-[#EEF2F7]' : lesson.status !== 'locked' && 'hover:bg-[#F5F6F8]'" @click="emit('select', lesson.no)">
    <span class="grid size-7 shrink-0 place-items-center rounded-[7px]" :class="iconBox[lesson.status]"><i class="fa-solid fa-play text-[11px]"></i></span>
    <span class="min-w-0 flex-1">
      <span class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-[20px]" :class="{ 'font-semibold text-[#1B3A5C]': lesson.status === 'current', 'text-[#5F6775]': lesson.status === 'locked', 'text-[#111]': lesson.status === 'done' || lesson.status === 'preview' }">
        {{ lesson.label }} {{ lesson.title }}
        <span v-if="lesson.status === 'current'" class="rounded bg-[#1B3A5C] px-[7px] py-[2px] text-[11px] font-bold leading-[14px] text-white">目前進度</span>
      </span>
      <span class="text-[12px] text-[#5F6775]">{{ lesson.duration }}</span>
    </span>
    <span v-if="lesson.status === 'preview'" class="shrink-0 rounded-full bg-[#2563EB] px-2.5 py-1 text-[12px] font-bold text-white">免費試看</span>
    <span v-else class="grid size-5 shrink-0 place-items-center rounded-full" :class="{ 'bg-[#1A5C3A] text-white': lesson.status === 'done', 'bg-[#1B3A5C] text-white': lesson.status === 'current', 'border border-[#E5E7EB] bg-[#F0F2F5]': lesson.status === 'locked' }">
      <i v-if="lesson.status === 'done'" class="fa-solid fa-check text-[9px]"></i>
      <i v-else-if="lesson.status === 'current'" class="fa-solid fa-pause text-[8px]"></i>
      <span v-else class="size-[5px] rounded-full bg-[#A0A6AF]"></span>
      <span class="sr-only">{{ lesson.status === 'done' ? '已完成' : lesson.status === 'current' ? '目前進度' : lockReason }}</span>
    </span>
  </button>
</template>
