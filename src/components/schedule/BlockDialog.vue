<script setup>
import { computed, ref } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import ModalCard from '../common/ModalCard.vue'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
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
const course = getCourse(props.block.courseId)
const { theme } = getDomain(course.category)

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
const times = [['凌晨', 0], ['早上', 6], ['下午', 12], ['晚上', 18]].map(([label, from]) => ({
  label, hours: HOURS.filter((h) => h >= from && h < from + 6).flatMap((h) => [h, h + 0.5]).filter((h) => h + props.block.span <= DAY_END)
}))

const date = ref(missed ? dates[0].key : toDateKey(start))
const hour = ref(props.block.startHour)
const target = computed(() => {
  const { weekOffset, dayIdx } = dates.find((d) => d.key === date.value)
  return { weekOffset, dayIdx, startHour: hour.value }
})
const unchanged = computed(() => sameSlot(target.value, props.block))
const others = [
  { event: 'postpone', icon: 'skip-forward-fill', tone: 'text-warn', title: missed ? '這次沒上到，往後順延' : '這次沒空，往後順延', note: '空下這一格，後面的章節依序往後' },
  { event: 'open', icon: 'play-fill', tone: 'text-brand', title: '現在就上', note: '提早上完也算進度' }
]
const check = computed(() => (unchanged.value ? { ok: false } : checkMove(props.plan, props.block, target.value, now)))
</script>

<template>
  <ModalCard labelledby="block-title" width="max-w-[460px]" @close="emit('close')">
    <header class="flex items-center gap-4 rounded-t-[28px] py-5 pl-5 pr-16 md:pl-7" :style="{ background: theme.light }">
      <CourseArt :course="course" kind="thumb" class="h-[58px] w-[92px] shrink-0 rounded-[14px]" />
      <div class="min-w-0">
        <h2 id="block-title" class="text-[19px] leading-[1.35] text-ink">{{ block.title }}</h2>
        <p class="mt-0.5 text-[14px] leading-[1.5] text-body">{{ label(start) }} {{ block.timeRange }}・{{ block.chapter }}</p>
      </div>
    </header>

    <div class="p-5 md:p-7">
      <h3 class="text-[17px] text-ink">換到別的時間</h3>
      <div class="mt-3 grid grid-cols-[1.4fr_1fr] gap-3">
        <label class="text-[14px] text-mute">日期<select v-model="date" data-autofocus class="field mt-1.5"><option v-for="d in dates" :key="d.key" :value="d.key">{{ d.label }}</option></select></label>
        <label class="text-[14px] text-mute">開始時間<select v-model="hour" class="field mt-1.5"><optgroup v-for="t in times" :key="t.label" :label="t.label"><option v-for="h in t.hours" :key="h" :value="h">{{ clock(h) }}</option></optgroup></select></label>
      </div>
      <p class="mt-2.5 flex min-h-6 items-center gap-1.5 text-[15px] font-medium" :class="check.reason ? 'text-bad' : check.swap ? 'text-warn' : 'text-ok'" aria-live="polite">
        <template v-if="check.reason">{{ check.reason }}</template>
        <template v-else-if="check.swap">這個時間有「{{ check.swap.title }}」，兩堂課會互換</template>
        <template v-else-if="check.ok"><AppIcon name="check-circle-fill" />{{ rangeOf(hour, block.span) }} 有空</template>
      </p>
      <button type="button" :disabled="!check.ok" class="btn btn-primary mt-2 w-full" @click="emit('move', target)">{{ check.swap ? '互換這兩堂課' : '換到這個時間' }}</button>

      <div class="mt-5 grid gap-2.5 border-t-2 border-dotted border-line pt-5">
        <button v-for="o in others" :key="o.event" type="button" class="group flex w-full items-center gap-3.5 rounded-[18px] bg-page px-4 py-3 text-left transition-colors hover:bg-sunken" @click="emit(o.event)">
          <span class="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[20px] shadow-sm" :class="o.tone"><AppIcon :name="o.icon" /></span>
          <span><b class="block font-display text-[16px] font-normal leading-[1.4] text-ink">{{ o.title }}</b><span class="block text-[14px] text-mute">{{ o.note }}</span></span>
          <AppIcon name="caret-right" class="ml-auto text-[14px] text-mute transition-transform group-hover:translate-x-1" />
        </button>
      </div>
      <p class="mt-4 text-[14px] leading-[1.6] text-mute">只改這一次。每週固定的時段要到「編輯安排學習時間」調整。</p>
    </div>
  </ModalCard>
</template>
