<script setup>
import { slotId } from '../../utils/planEdit.js'

defineProps({
  /** { title, chapter, section, timeRange, color, done, span } */
  block: { type: Object, required: true },
  /** 「週四」，給螢幕閱讀器用 */
  day: { type: String, required: true },
  /** 上完的不能再調整 */
  adjustable: { type: Boolean, default: false },
  dragging: { type: Boolean, default: false }
})
/* open 去上課；adjust 換時段或順延；grab 開始拖曳 */
defineEmits(['open', 'adjust', 'grab'])
</script>

<template>
  <div class="group absolute select-none" :class="dragging ? 'z-30' : 'transition-transform duration-200 hover:z-10 hover:-translate-y-0.5'">
    <button type="button" :title="`${block.title}：${block.chapter}`" draggable="false"
      class="lesson" :class="{ slim: block.span < 1, done: block.done, 'is-dragging cursor-grabbing!': dragging }"
      :style="{ '--c': block.color }" @pointerdown="adjustable && $emit('grab', $event)" @click="$emit('open')">
      <span class="flex items-center gap-1 text-[13px] font-semibold leading-[18px]" :class="adjustable && 'pr-6'"><AppIcon v-if="block.done" name="check-circle-fill" class="tick" role="img" aria-label="已完成" /><span class="truncate">{{ block.title }}</span></span>
      <span v-if="block.span >= 1" class="block truncate text-[12px] leading-[17px]">{{ block.chapter }}</span>
      <span class="block truncate text-[12px] leading-[17px] tabular-nums"><span class="sr-only">{{ day }}</span>{{ block.timeRange }}<template v-if="block.span < 1"> · {{ block.section }}</template></span>
    </button>
    <button v-if="adjustable && !dragging" type="button" :aria-label="`調整 ${day} ${block.timeRange} ${block.title}`" title="換時段或順延" :data-slot="slotId(block)"
      class="scroll-my-36 absolute right-1 top-1 grid size-6 place-items-center rounded-full text-[17px] text-white transition-colors hover:bg-white/25" @click="$emit('adjust')"><AppIcon name="dots-three" /></button>
  </div>
</template>

<style scoped>
/* 沒上的是實心、有厚度，看得出來可以拿起來；上完的退成淡色 */
.lesson { width: 100%; height: 100%; overflow: hidden; border-radius: 12px; padding: 7px 8px 0 11px; text-align: left; color: #fff; background: var(--c); box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.18); transition: box-shadow 0.2s, rotate 0.2s var(--ease-spring), scale 0.2s var(--ease-spring); }
.lesson.slim { padding-top: 3px; }
.lesson:hover { box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.18), 0 10px 18px -10px var(--c); }
.lesson.done { color: var(--color-ink); background: color-mix(in srgb, var(--c) 13%, white); box-shadow: none; }
.lesson .tick { color: var(--c); }
.is-dragging { rotate: 2deg; scale: 1.04; box-shadow: inset 0 -4px 0 rgb(0 0 0 / 0.18), 0 26px 36px -14px rgb(16 35 61 / 0.55) !important; }
</style>
