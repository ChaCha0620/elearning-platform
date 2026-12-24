<script setup>
import { duration } from '../../utils/format.js'

defineProps({
  /** 還沒上完的已購課程，依建議的順序 */
  courses: { type: Array, required: true },
  selected: { type: Array, required: true },
  /** 剛買的課程 id */
  fresh: { type: Array, default: () => [] }
})
defineEmits(['toggle'])
</script>

<template>
  <div class="flex-1 overflow-y-auto px-4 py-4 md:px-8">
    <h3 class="text-[12px] font-bold text-[#666]">{{ fresh.length ? '剛買的課已經勾好，其他已購課程列在下面' : '上到一半的排在前面，其餘由基礎到實戰' }}</h3>
    <div class="mt-3 space-y-2.5">
      <label v-for="c in courses" :key="c.id" class="relative flex cursor-pointer items-center gap-3.5 overflow-hidden rounded-[14px] border py-3.5 pl-5 pr-4 transition-all has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#3672B5]"
        :class="!selected.includes(c.id) && 'border-[#E5E7EB] bg-white hover:border-[#C5CDD6]'" :style="selected.includes(c.id) ? { borderColor: c.color, backgroundColor: c.color + '1F' } : null">
        <span class="absolute inset-y-0 left-0 w-1" :style="{ backgroundColor: selected.includes(c.id) ? c.color : '#E5E7EB' }"></span>
        <input type="checkbox" class="sr-only" :checked="selected.includes(c.id)" @change="$emit('toggle', c.id)" />
        <span class="grid size-5 shrink-0 place-items-center rounded-[6px] border-2 transition-colors" :style="selected.includes(c.id) ? { backgroundColor: c.color, borderColor: c.color } : { borderColor: '#C5CDD6' }">
          <i v-if="selected.includes(c.id)" class="fa-solid fa-check text-[10px] text-white"></i>
        </span>
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="text-[14px] text-[#111]" :class="selected.includes(c.id) ? 'font-bold' : 'font-medium'">{{ c.title }}</span>
            <span class="rounded px-[7px] py-px text-[11px] font-semibold text-white" :style="{ backgroundColor: c.color }">{{ c.category }} · {{ c.level }}</span>
            <span v-if="fresh.includes(c.id)" class="rounded bg-[#FFF1E8] px-[7px] py-px text-[11px] font-semibold text-[#B23C00]">剛購買</span>
          </span>
          <span class="mt-1 block text-[12px] text-[#666]">{{ c.instructor }} · 已完成 {{ c.progress }}%</span>
          <span class="mt-1.5 flex items-center gap-2.5">
            <span class="h-1 flex-1 overflow-hidden rounded-sm bg-[#DDE2E9]"><span class="block h-full rounded-sm transition-all" :style="{ width: c.progress + '%', backgroundColor: c.color }"></span></span>
            <span class="shrink-0 text-[12px] font-semibold text-[#444]">還剩 {{ duration(c.hoursLeft) }}</span>
          </span>
        </span>
      </label>
    </div>
  </div>
</template>
