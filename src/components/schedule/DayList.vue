<script setup>
import { slotId } from '../../utils/planEdit.js'

/** 手機放不下七天的格子，改成一天一段的清單 */
defineProps({
  /** [{ label, date, isToday, items: [{ key, timeRange, title, chapter, color, done, blocked }] }] */
  days: { type: Array, required: true },
  /** 點下去會做什麼，給螢幕閱讀器用 */
  action: { type: String, required: true },
  /** 還沒上完的那幾格多一顆「⋯」，可以換時段或順延 */
  adjustable: { type: Boolean, default: false }
})
defineEmits(['pick', 'adjust'])
</script>

<template>
  <ol class="space-y-4">
    <li v-for="d in days" :key="d.date">
      <h3 class="flex items-center gap-2 text-[13px] font-bold text-[#111]">{{ d.label }} {{ d.date }}<span v-if="d.isToday" class="rounded-full bg-[#1B3A5C] px-2 py-0.5 text-[11px] text-white">今天</span></h3>
      <p v-if="!d.items.length" class="mt-1.5 text-[13px] text-[#666]">沒有排課</p>
      <div v-for="b in d.items" :key="b.key" class="relative mt-2 flex overflow-hidden rounded-xl" :class="b.blocked && 'border-2 border-dashed border-[#E5A0A0] bg-[#FEF2F2]'" :style="b.blocked ? null : { backgroundColor: b.color }">
        <button type="button" class="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 pr-3 text-left transition-transform active:scale-[0.99]" :class="b.blocked ? 'text-[#A12B2B]' : 'text-white'" @click="$emit('pick', b)">
          <span v-if="!b.blocked" class="absolute inset-y-0 left-0 w-[3px] bg-white/35"></span>
          <span class="w-[84px] shrink-0 text-[12px] tabular-nums">{{ b.timeRange }}</span>
          <span v-if="b.blocked" class="flex-1 text-[13px] font-bold">✕ 已封鎖，點一下恢復</span>
          <span v-else class="min-w-0 flex-1">
            <span class="block truncate text-[13px] font-bold">{{ b.title }}</span>
            <span class="block truncate text-[12px] text-white/85">{{ b.chapter }}</span>
          </span>
          <i v-if="b.done" class="fa-solid fa-circle-check shrink-0" role="img" aria-label="已完成"></i>
          <span class="sr-only">{{ b.blocked ? '' : action }}</span>
        </button>
        <button v-if="adjustable && !b.done && !b.blocked" type="button" :aria-label="`調整 ${d.label} ${b.timeRange} ${b.title}`" :data-slot="slotId(b)" class="scroll-my-36 grid w-12 shrink-0 place-items-center border-l border-white/20 text-[15px] text-white active:bg-white/15" @click="$emit('adjust', b)"><i class="fa-solid fa-ellipsis"></i></button>
      </div>
    </li>
  </ol>
</template>
