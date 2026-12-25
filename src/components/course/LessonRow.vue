<script setup>
/** 大綱裡的一列。status：done 已完成、current 目前進度、open 可以看、preview 免費試看、locked 還沒買 */
defineProps({
  lesson: { type: Object, required: true },
  /* 單元的最後一章，不用再往下連 */
  last: { type: Boolean, default: false }
})
const emit = defineEmits(['select'])

const LOCKED = '加入課程後就能觀看'
const iconBox = { done: 'bg-ok text-white', current: 'bg-brand text-white', preview: 'bg-brand text-white', open: 'bg-brand-soft text-brand-deep group-hover:bg-brand group-hover:text-white', locked: 'bg-white' }
</script>

<template>
  <button type="button" :disabled="lesson.status === 'locked'" :title="lesson.status === 'locked' ? LOCKED : ''"
    class="group relative flex w-full items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors duration-200 disabled:cursor-not-allowed md:px-4"
    :class="lesson.status === 'current' ? 'bg-brand-soft' : lesson.status !== 'locked' && 'hover:bg-page'" @click="emit('select', lesson.no)">
    <!-- 一章一個點；上完的點用實線連起來 -->
    <span v-if="!last" aria-hidden="true" class="absolute left-[25px] top-1/2 z-0 h-full border-l-[3px] md:left-[29px]" :class="lesson.status === 'done' ? 'border-ok' : 'border-dotted border-line-strong'"></span>
    <span class="relative z-[1] grid size-7 shrink-0 place-items-center rounded-full text-[12px] transition-colors duration-200" :class="iconBox[lesson.status]">
      <AppIcon v-if="lesson.status !== 'locked'" :name="lesson.status === 'done' ? 'check' : 'play-fill'" />
      <span v-else class="size-2.5 rounded-full bg-line-strong"></span>
      <span class="sr-only">{{ { done: '已完成', current: '目前進度', preview: '免費試看', locked: LOCKED }[lesson.status] }}</span>
    </span>
    <span class="min-w-0 flex-1 text-[15px] leading-[1.5]" :class="lesson.status === 'locked' ? 'text-body' : 'text-ink'"><span class="mr-2 text-[14px] text-mute">{{ lesson.label }}</span><span :class="lesson.status === 'current' && 'font-semibold'">{{ lesson.title }}</span></span>
    <span v-if="lesson.status === 'current'" class="shrink-0 rounded-full bg-brand px-2.5 py-1.5 text-[13px] font-semibold leading-none text-white max-sm:hidden">目前進度</span>
    <span v-else-if="lesson.status === 'preview'" class="shrink-0 rounded-full bg-brand px-2.5 py-1.5 text-[13px] font-semibold leading-none text-white">免費試看</span>
    <span class="shrink-0 text-[14px] text-mute" :class="lesson.status === 'preview' && 'max-sm:hidden'">{{ lesson.duration }}</span>
  </button>
</template>
