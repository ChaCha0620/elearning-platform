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
  <ol class="grid gap-5">
    <li v-for="d in days" :key="d.date" class="grid grid-cols-[46px_minmax(0,1fr)] gap-3">
      <h3 class="text-center font-sans">
        <span class="block text-[13px]" :class="d.isToday ? 'font-semibold text-brand-deep' : 'text-mute'">{{ d.isToday ? '今天' : d.label }}</span>
        <span class="mt-1 mx-auto grid size-[40px] place-items-center rounded-full font-display text-[17px]" :class="d.isToday ? 'bg-brand text-white' : 'bg-page text-ink'" :aria-label="d.date">{{ d.date.split('/')[1] }}</span>
      </h3>
      <div class="grid content-start gap-2">
        <p v-if="!d.items.length" class="self-center pt-6 text-[15px] text-mute">沒有排課</p>
        <div v-for="b in d.items" :key="b.key" class="relative flex overflow-hidden rounded-[16px]" :class="b.blocked && 'border-2 border-dashed border-bad-line bg-bad-soft'" :style="b.blocked ? null : { background: b.done ? `color-mix(in srgb, ${b.color} 13%, white)` : b.color }">
          <button type="button" class="min-w-0 flex-1 px-4 py-3 text-left transition-transform active:scale-[0.99]" :class="b.blocked ? 'text-bad' : b.done ? 'text-ink' : 'text-white'" @click="$emit('pick', b)">
            <span class="block text-[13px] tabular-nums">{{ b.timeRange }}</span>
            <span v-if="b.blocked" class="mt-0.5 flex items-center gap-1.5 text-[15px] font-semibold"><AppIcon name="prohibit" />已封鎖，點一下恢復</span>
            <template v-else>
              <span class="mt-0.5 flex items-center gap-1.5 text-[16px] font-semibold leading-[1.4]"><AppIcon v-if="b.done" name="check-circle-fill" :style="{ color: b.color }" role="img" aria-label="已完成" /><span class="truncate">{{ b.title }}</span></span>
              <span class="block truncate text-[14px]">{{ b.chapter }}</span>
            </template>
            <span class="sr-only">{{ b.blocked ? '' : action }}</span>
          </button>
          <button v-if="adjustable && !b.done && !b.blocked" type="button" :aria-label="`調整 ${d.label} ${b.timeRange} ${b.title}`" :data-slot="slotId(b)" class="scroll-my-36 grid w-12 shrink-0 place-items-center text-[22px] text-white active:bg-white/15" @click="$emit('adjust', b)"><AppIcon name="dots-three" /></button>
        </div>
      </div>
    </li>
  </ol>
</template>
