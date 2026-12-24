<script setup>
import { computed, ref } from 'vue'
import { useDialog } from '../../composables/useDialog.js'
import { blockStart } from '../../utils/agenda.js'
import { DAY_END, HOURS, WEEKDAYS, clock, rangeOf } from '../../utils/coursePlan.js'
import { checkMove, sameSlot } from '../../utils/planEdit.js'
import { mondayOf, parseDateKey, toDateKey, weeksBetween } from '../../utils/week.js'

/** 調整課表上的一格：換到別的時間，或這次沒空往後順延。手機與鍵盤使用者不用拖曳也能微調 */
const props = defineProps({
  plan: { type: Object, required: true },
  block: { type: Object, required: true }
})
const emit = defineEmits(['close', 'open', 'move', 'postpone'])
const root = ref(null)
useDialog(root, () => emit('close'))

const now = new Date()
const start = blockStart(props.plan, props.block)
const missed = start < now
const label = (d) => `${d.getMonth() + 1}/${d.getDate()}（${WEEKDAYS[(d.getDay() + 6) % 7]}）`

/* 今天起四週內的日期；原本就排得更晚的，從那一天的前後挑 */
const monday = parseDateKey(props.plan.startDate)
const first = !missed && start - now > 21 * 86400000 ? mondayOf(start) : now
const dates = Array.from({ length: 28 }, (_, i) => {
  const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i)
  return { key: toDateKey(d), label: `${label(d)}${toDateKey(d) === toDateKey(now) ? ' 今天' : ''}`, weekOffset: weeksBetween(monday, d), dayIdx: (d.getDay() + 6) % 7 }
})
const times = HOURS.flatMap((h) => [h, h + 0.5]).filter((h) => h + props.block.span <= DAY_END)

const date = ref(missed ? dates[0].key : toDateKey(start))
const hour = ref(props.block.startHour)
const target = computed(() => {
  const { weekOffset, dayIdx } = dates.find((d) => d.key === date.value)
  return { weekOffset, dayIdx, startHour: hour.value }
})
const unchanged = computed(() => sameSlot(target.value, props.block))
const check = computed(() => (unchanged.value ? { ok: false } : checkMove(props.plan, props.block, target.value, now)))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm" @mousedown.self="emit('close')">
      <div ref="root" role="dialog" aria-modal="true" aria-labelledby="block-title" class="relative m-auto w-full max-w-[440px] overflow-hidden rounded-2xl bg-white shadow-2xl outline-none">
        <header class="relative border-b border-[#E5E7EB] py-5 pl-7 pr-14">
          <span class="absolute inset-y-0 left-0 w-1.5" :style="{ backgroundColor: block.color }"></span>
          <h2 id="block-title" class="text-[17px] font-extrabold leading-6 text-[#111]">{{ block.title }}</h2>
          <p class="mt-1 text-[13px] text-[#666]">{{ label(start) }} {{ block.timeRange }} · {{ block.chapter }}</p>
          <button type="button" aria-label="關閉" class="absolute right-4 top-4 grid size-9 place-items-center rounded-lg bg-[#F3F4F6] text-[#666] transition-colors hover:bg-[#E5E7EB]" @click="emit('close')"><i class="fa-solid fa-xmark text-[13px]"></i></button>
        </header>

        <div class="p-7 pt-5">
          <h3 class="text-[14px] font-bold text-[#111]">換到別的時間</h3>
          <div class="mt-2.5 grid grid-cols-[1.4fr_1fr] gap-2.5">
            <label class="text-[12px] text-[#666]">日期<select v-model="date" data-autofocus class="field mt-1"><option v-for="d in dates" :key="d.key" :value="d.key">{{ d.label }}</option></select></label>
            <label class="text-[12px] text-[#666]">開始時間<select v-model="hour" class="field mt-1"><option v-for="h in times" :key="h" :value="h">{{ clock(h) }}</option></select></label>
          </div>
          <p class="mt-2 min-h-5 text-[13px]" :class="check.reason ? 'text-[#C0392B]' : check.swap ? 'text-[#92600A]' : 'text-[#1A5C3A]'" aria-live="polite">
            <template v-if="check.reason">{{ check.reason }}</template>
            <template v-else-if="check.swap">這個時間有「{{ check.swap.title }}」，兩堂課會互換</template>
            <template v-else-if="check.ok">✓ {{ rangeOf(hour, block.span) }} 有空</template>
          </p>
          <button type="button" :disabled="!check.ok" class="btn mt-2 !min-h-11 w-full" @click="emit('move', target)">{{ check.swap ? '互換這兩堂課' : '換到這個時間' }}</button>

          <button type="button" class="mt-3 flex w-full items-center gap-3 rounded-xl border border-[#E4E6EA] px-4 py-3 text-left transition-colors hover:border-[#1B3A5C]/40 hover:bg-[#F8F9FA]" @click="emit('postpone')">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#FFF3E0] text-[14px] text-[#B45309]"><i class="fa-solid fa-forward-step"></i></span>
            <span><b class="block text-[14px] text-[#111]">{{ missed ? '這次沒上到，往後順延' : '這次沒空，往後順延' }}</b><span class="block text-[12px] text-[#666]">空下這一格，後面的章節依序往後</span></span>
          </button>
          <button type="button" class="mt-2 flex w-full items-center gap-3 rounded-xl border border-[#E4E6EA] px-4 py-3 text-left transition-colors hover:border-[#1B3A5C]/40 hover:bg-[#F8F9FA]" @click="emit('open')">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#EEF2F7] text-[13px] text-[#1B3A5C]"><i class="fa-solid fa-play"></i></span>
            <span><b class="block text-[14px] text-[#111]">現在就上</b><span class="block text-[12px] text-[#666]">提早上完也算進度</span></span>
          </button>
          <p class="mt-4 text-[12px] leading-[18px] text-[#666]">只改這一次。每週固定的時段要到「編輯安排學習時間」調整。</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>
