<script setup>
/** 手機放不下七天的格子，改成一天一段的清單 */
defineProps({
  /** [{ label, date, isToday, items: [{ key, timeRange, title, chapter, color, done, blocked }] }] */
  days: { type: Array, required: true },
  /** 點下去會做什麼，給螢幕閱讀器用 */
  action: { type: String, required: true }
})
defineEmits(['pick'])
</script>

<template>
  <ol class="space-y-4">
    <li v-for="d in days" :key="d.date">
      <h3 class="flex items-center gap-2 text-[13px] font-bold text-[#111]">{{ d.label }} {{ d.date }}<span v-if="d.isToday" class="rounded-full bg-[#1B3A5C] px-2 py-0.5 text-[11px] text-white">今天</span></h3>
      <p v-if="!d.items.length" class="mt-1.5 text-[13px] text-[#666]">沒有排課</p>
      <button v-for="b in d.items" :key="b.key" type="button" class="relative mt-2 flex w-full items-center gap-3 overflow-hidden rounded-xl py-3 pl-4 pr-3 text-left text-white transition-transform active:scale-[0.99]"
        :class="b.blocked && 'border-2 border-dashed border-[#E5A0A0] bg-[#FEF2F2] !text-[#A12B2B]'" :style="b.blocked ? null : { backgroundColor: b.color }" @click="$emit('pick', b)">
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
    </li>
  </ol>
</template>
