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
  <div class="group absolute select-none" :class="dragging ? 'z-30 opacity-95' : 'transition-transform duration-200 hover:z-10 hover:-translate-y-0.5'">
    <button type="button" :title="`${block.title}：${block.chapter}`" draggable="false"
      class="relative block size-full overflow-hidden rounded-lg pl-3 pr-2 text-left text-white shadow-[0_2px_8px_rgba(27,58,92,0.15)] transition-shadow duration-200"
      :class="[block.span < 1 ? 'py-1' : 'py-2', dragging ? '!cursor-grabbing shadow-[0_12px_28px_rgba(27,58,92,0.35)]' : 'hover:shadow-md']"
      :style="{ backgroundColor: block.color }" @pointerdown="adjustable && $emit('grab', $event)" @click="$emit('open')">
      <span class="absolute inset-y-0 left-0 w-[3px] bg-white/35"></span>
      <span class="block truncate text-[12px] font-bold leading-[17px]" :class="adjustable && 'pr-5'"><i v-if="block.done" class="fa-solid fa-circle-check mr-1" role="img" aria-label="已完成"></i>{{ block.title }}</span>
      <span v-if="block.span >= 1" class="block truncate text-[11px] leading-[17px] text-white/85">{{ block.chapter }}</span>
      <span class="block truncate text-[11px] leading-[16px] text-white/85"><span class="sr-only">{{ day }}</span>{{ block.timeRange }}<template v-if="block.span < 1"> · {{ block.section }}</template></span>
    </button>
    <button v-if="adjustable && !dragging" type="button" :aria-label="`調整 ${day} ${block.timeRange} ${block.title}`" title="換時段或順延" :data-slot="slotId(block)"
      class="scroll-my-36 absolute right-0.5 top-0.5 grid size-6 place-items-center rounded-md text-[13px] text-white/80 transition-colors hover:bg-white/20 hover:text-white" @click="$emit('adjust')"><i class="fa-solid fa-ellipsis"></i></button>
  </div>
</template>
