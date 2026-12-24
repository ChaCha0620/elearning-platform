<script setup>
import { computed, ref, watch } from 'vue'
import LessonRow from './LessonRow.vue'

/** 一個單元：章節、單元測驗、作業或作品，以及全部完成時的提示 */
const props = defineProps({
  unit: { type: Object, required: true },
  owned: { type: Boolean, default: false },
  open: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'quiz', 'assignment'])

const isOpen = ref(props.open)
watch(() => props.open, (v) => { isOpen.value = v })

const meta = computed(() => [
  `${props.unit.totalCount} 支影片`,
  props.unit.quiz && '1 份測驗',
  props.unit.assignment && (props.unit.assignment.kind === '作業' ? '1 份作業' : '1 件作品'),
  props.owned && props.unit.status !== 'done' && props.unit.completedCount && `已看 ${props.unit.completedCount} 支`
].filter(Boolean).join(' · '))

/* 章節之外的事；都不影響章節解鎖 */
const tasks = computed(() => {
  const { quiz, quizResult, assignment, submission } = props.unit
  return [
    quiz && {
      event: 'quiz', icon: 'fa-circle-question', title: `單元測驗：${quiz.title}`, done: Boolean(quizResult?.passedAt),
      note: `${quiz.count} 題，${props.owned ? '測測看自己記得多少' : '先看看自己跟不跟得上'}`,
      badge: quizResult ? `答對 ${quizResult.score} / ${quizResult.total}` : props.owned ? '待測驗' : '試試看'
    },
    assignment && {
      event: 'assignment', icon: 'fa-pen-to-square', title: `${assignment.kind}：${assignment.title}`, done: Boolean(submission),
      note: assignment.required ? '這門課用它驗收，繳交後就有證書' : '不影響課程進度，隨時都能繳交',
      badge: submission ? '已繳交' : props.owned && '待繳交'
    }
  ].filter(Boolean)
})

const badge = {
  done: { text: '已完成', class: 'bg-[#D4EFE1] text-[#1A5C3A]' },
  current: { text: '▶ 進行中', class: 'bg-[#EEF2F7] text-[#1B3A5C]' },
  locked: { text: '尚未開始', class: 'bg-[#F0F2F5] text-[#666]' }
}
</script>

<template>
  <div class="overflow-hidden rounded-[14px] border bg-white transition-shadow duration-200" :class="unit.status === 'current' ? 'border-[#1B3A5C] shadow-[0_4px_20px_rgba(27,58,92,0.1)]' : 'border-[#E5E7EB]'">
    <button type="button" :aria-expanded="isOpen" class="flex w-full items-center gap-[14px] px-4 py-4 text-left transition-colors duration-150 hover:bg-[#FAFBFC] md:px-5" @click="isOpen = !isOpen">
      <span class="grid size-8 shrink-0 place-items-center rounded-full" :class="{ 'bg-[#1A5C3A] text-white': unit.status === 'done', 'bg-[#1B3A5C] text-white': unit.status === 'current', 'bg-[#F0F2F5] text-[#5F6775]': unit.status === 'locked' }">
        <span v-if="!owned" class="text-[13px] font-bold">{{ unit.index }}</span>
        <i v-else class="fa-solid text-[11px]" :class="{ 'fa-check': unit.status === 'done', 'fa-play': unit.status === 'current', 'fa-lock': unit.status === 'locked' }"></i>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-[14px] font-bold tracking-[-0.14px] text-[#111]">單元 {{ unit.index }}：{{ unit.title }}</span>
        <span class="block text-[12px] font-medium text-[#666]">{{ meta }}</span>
      </span>
      <span v-if="owned" class="shrink-0 rounded-[6px] px-[10px] py-[3px] text-[12px] font-bold max-sm:hidden" :class="badge[unit.status].class">{{ badge[unit.status].text }}</span>
      <i class="fa-solid fa-chevron-down text-[12px] text-[#5F6775] transition-transform duration-200" :class="isOpen && 'rotate-180'"></i>
    </button>

    <div v-show="isOpen" class="border-t border-[#F0F2F5] px-2 pb-3 pt-3 md:px-5">
      <div class="flex flex-col gap-1">
        <LessonRow v-for="l in unit.lessons" :key="l.no" :lesson="l" :lock-reason="owned ? '看完前面的章節就會解鎖' : '加入課程後就能觀看'" @select="emit('select', $event)" />

        <button v-for="t in tasks" :key="t.event" type="button" class="mt-1 flex w-full items-center gap-3 rounded-[12px] border border-dashed px-3 py-3 text-left transition-all duration-200 md:px-[17px]"
          :class="t.done ? 'border-[#9BD1B3] bg-[#F3FAF6] hover:bg-[#EAF6EF]' : 'border-[#C9D3DE] bg-[#F7F9FB] hover:bg-[#EEF2F7]'" @click="emit(t.event, unit.index)">
          <span class="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white"><i class="fa-solid text-[14px]" :class="[t.icon, t.done ? 'text-[#1A5C3A]' : 'text-[#1B3A5C]']"></i></span>
          <span class="min-w-0 flex-1">
            <span class="block text-[14px] font-bold text-[#222]">{{ t.title }}</span>
            <span class="block text-[12px] text-[#666]">{{ t.note }}</span>
          </span>
          <span v-if="t.badge" class="shrink-0 rounded-[6px] px-[10px] py-[5px] text-[12px] font-bold" :class="t.done ? 'bg-[#D4EFE1] text-[#1A5C3A]' : 'bg-white text-[#1B3A5C]'">{{ t.done ? '✓ ' : '' }}{{ t.badge }}<i class="fa-solid fa-chevron-right ml-1 text-[10px]"></i></span>
        </button>
      </div>
      <p v-if="unit.status === 'done'" class="mt-2 rounded-lg bg-[#D4EFE1] px-3 py-2 text-[12px] font-medium text-[#1A5C3A]">本單元已全數完成！</p>
    </div>
  </div>
</template>
