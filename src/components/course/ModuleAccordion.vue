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

/* 章節之外的事；都不影響進度 */
const tasks = computed(() => {
  const { quiz, quizResult, assignment, submission } = props.unit
  return [
    quiz && {
      event: 'quiz', icon: 'exam-duotone', title: `單元測驗：${quiz.title}`, done: Boolean(quizResult?.passedAt),
      note: `${quiz.count} 題，${props.owned ? '測測看自己記得多少' : '先看看自己跟不跟得上'}`,
      badge: quizResult ? `答對 ${quizResult.score} / ${quizResult.total}` : props.owned ? '待測驗' : '試試看'
    },
    assignment && {
      event: 'assignment', icon: 'note-pencil-duotone', title: `${assignment.kind}：${assignment.title}`, done: Boolean(submission),
      note: assignment.required ? '這門課用它驗收，繳交後就有證書' : '不影響課程進度，隨時都能繳交',
      badge: submission ? '已繳交' : props.owned && '待繳交'
    }
  ].filter(Boolean)
})

const badge = {
  done: { text: '已完成', class: 'bg-ok-soft text-ok' },
  current: { text: '進行中', class: 'bg-brand-soft text-brand-deep' },
  started: { text: '進行中', class: 'bg-brand-soft text-brand-deep' },
  waiting: { text: '尚未開始', class: 'bg-sunken text-mute' }
}
</script>

<template>
  <div class="rounded-[20px] border-2 transition-colors duration-200" :class="unit.status === 'current' ? 'border-brand' : 'border-line'">
    <button type="button" :aria-expanded="isOpen" class="flex w-full items-center gap-4 rounded-[18px] px-4 py-4 text-left transition-colors duration-150 hover:bg-page md:px-5" @click="isOpen = !isOpen">
      <span class="grid size-10 shrink-0 place-items-center rounded-full font-display text-[16px]" :class="{ 'bg-ok text-white': unit.status === 'done', 'bg-brand text-white': unit.status === 'current' || !owned, 'bg-brand-soft text-brand-deep': owned && unit.status === 'started', 'bg-sunken text-mute': owned && unit.status === 'waiting' }">
        <AppIcon v-if="unit.status === 'done'" name="check" /><template v-else>{{ unit.index }}</template>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-display text-[17px] leading-[1.45] text-ink">{{ unit.title }}</span>
        <span class="mt-0.5 block text-[14px] text-mute"><span class="sr-only">單元 {{ unit.index }}：</span>{{ meta }}</span>
      </span>
      <span v-if="owned" class="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold leading-none max-sm:hidden" :class="badge[unit.status].class">{{ badge[unit.status].text }}</span>
      <AppIcon name="caret-down" class="text-[15px] text-mute transition-transform duration-300" :class="isOpen && 'rotate-180'" />
    </button>

    <div class="fold" :class="isOpen && 'open'" :inert="!isOpen">
      <div class="min-h-0 overflow-hidden">
        <div class="px-2 pb-3 md:px-4 md:pb-4">
          <p class="mx-2 mb-3 flex items-start gap-2 rounded-2xl bg-page px-4 py-3 text-[15px] leading-[1.55] text-ink"><AppIcon name="flag-checkered-duotone" class="mt-0.5 text-[20px] text-brand" /><span><span class="text-mute">這個單元結束時：</span>{{ unit.result }}</span></p>
          <LessonRow v-for="(l, i) in unit.lessons" :key="l.no" :lesson="l" :last="i === unit.lessons.length - 1" @select="emit('select', $event)" />

          <button v-for="t in tasks" :key="t.event" type="button" class="group mt-2.5 flex w-full items-center gap-4 rounded-[18px] px-4 py-3.5 text-left transition-[background-color,box-shadow] duration-200 hover:shadow-md"
            :class="t.done ? 'bg-ok-soft' : 'bg-brand-soft'" @click="emit(t.event, unit.index)">
            <AppIcon :name="t.icon" class="text-[28px]" :class="t.done ? 'text-ok' : 'text-brand'" />
            <span class="min-w-0 flex-1">
              <span class="block font-display text-[16px] leading-[1.45] text-ink">{{ t.title }}</span>
              <span class="mt-0.5 block text-[14px] text-body">{{ t.note }}</span>
            </span>
            <span v-if="t.badge" class="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-2 text-[13px] font-semibold leading-none" :class="t.done ? 'text-ok' : 'text-brand-deep'"><AppIcon v-if="t.done" name="check" />{{ t.badge }}<AppIcon name="caret-right" class="text-[11px] transition-transform duration-200 group-hover:translate-x-0.5" /></span>
          </button>
          <p v-if="unit.status === 'done'" class="mt-3 px-4 text-[14px] font-semibold text-ok">本單元已全數完成！</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fold { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.36s var(--ease-out); }
.fold.open { grid-template-rows: 1fr; }
</style>
