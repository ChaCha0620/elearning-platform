<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import ConfirmDialog from '../common/ConfirmDialog.vue'
import { useDialog } from '../../composables/useDialog.js'
import { isAnswered } from '../../utils/diagnosis.js'

/**
 * 診斷與測驗共用的視窗：一次一題，答完播一小段分析，再把答案的結果（quiz.diagnose）交給外面。
 * 有 result 插槽時，結果接著顯示在同一個視窗裡；沒有就由外面關掉。
 */
const props = defineProps({ quiz: { type: Object, required: true } })
const emit = defineEmits(['close', 'finish'])

const phase = ref('quiz') // quiz → loading → result
const answers = ref({})
/* 按過「下一題」的答案才會影響後面的題目，選擇的當下不會透露對錯 */
const confirmed = ref({})
const index = ref(0)
const steps = computed(() => props.quiz.steps(confirmed.value))
const step = computed(() => steps.value[index.value])
const canGoNext = computed(() => Boolean(step.value) && isAnswered(step.value, answers.value))
const isLast = computed(() => index.value === steps.value.length - 1)

/* 程度測驗插在「你目前的程度」這一步裡，不另外算步驟；進度條在這一步內慢慢前進 */
const progress = computed(() => {
  const main = steps.value.filter((s) => !s.isTest)
  const passed = steps.value.slice(0, index.value + 1)
  const no = passed.filter((s) => !s.isTest).length
  const tests = steps.value.length - main.length
  const tested = passed.length - no
  return {
    text: main.length ? `步驟 ${no} / ${main.length}` : props.quiz.subtitle,
    percent: main.length ? ((no + (step.value?.isTest ? tested / (tests + 1) : 0)) / main.length) * 100 : (tested / tests) * 100
  }
})

function select(option) {
  const { id, multiple, resets = [] } = step.value
  if (multiple) {
    const chosen = answers.value[id] || []
    answers.value[id] = chosen.includes(option.value) ? chosen.filter((v) => v !== option.value) : [...chosen, option.value]
    return
  }
  /* 換了領域，先前選的程度與技能就不再適用 */
  if (answers.value[id] !== option.value) resets.forEach((key) => delete answers.value[key])
  answers.value[id] = option.value
}

function isSelected(option) {
  const value = answers.value[step.value.id]
  return step.value.multiple ? Boolean(value?.includes(option.value)) : value === option.value
}

/* 換題後從標題開始，螢幕報讀器會念出新的題目 */
const heading = ref(null)
function go(to) {
  index.value = to
  nextTick(() => heading.value?.focus())
}

function next() {
  if (!canGoNext.value) return
  confirmed.value = { ...answers.value }
  if (index.value < steps.value.length - 1) go(index.value + 1)
  else analyse()
}

/* ── 分析動畫 ── */
const loadingSteps = computed(() => props.quiz.loading || [
  steps.value.every((s) => s.lettered) ? '正在批改你的答案…' : '正在分析你的偏好…',
  '比對課程內容與技術關鍵字…', '計算各課程的符合度…', '產生個人化推薦結果…'
])
const loadingIndex = ref(0)
const loadingPercent = computed(() => Math.round((loadingIndex.value / loadingSteps.value.length) * 100))
let timer = null

function analyse() {
  phase.value = 'loading'
  timer = setInterval(() => {
    loadingIndex.value++
    if (loadingIndex.value < loadingSteps.value.length) return
    clearInterval(timer)
    timer = setTimeout(() => {
      emit('finish', props.quiz.diagnose(confirmed.value))
      phase.value = 'result'
      nextTick(() => dialog.value?.querySelector('[data-autofocus]')?.focus({ preventScroll: true }))
    }, 400)
  }, 450)
}
onBeforeUnmount(() => { clearInterval(timer); clearTimeout(timer) })

/* 已經答了幾題才離開，先確認一下 */
const leaving = ref(false)
const answered = computed(() => Object.keys(answers.value).length)
function leave() {
  if (phase.value === 'loading') return
  if (phase.value === 'quiz' && answered.value >= 3) leaving.value = true
  else emit('close')
}

const dialog = ref(null)
useDialog(dialog, leave)
</script>

<template>
  <div class="fixed inset-0 z-[105] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" @mousedown.self="leave">
    <div ref="dialog" role="dialog" aria-modal="true" :aria-label="quiz.title" class="relative flex max-h-[90vh] w-full max-w-[580px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none">
      <!-- 分析中 -->
      <div v-if="phase === 'loading'" class="flex flex-col items-center justify-center px-10 py-16">
        <div class="relative mb-8" aria-hidden="true">
          <div class="size-20 animate-pulse rounded-full bg-[#EEF2F7]"></div>
          <div class="absolute inset-0 flex items-center justify-center text-3xl">🔍</div>
          <div class="absolute -inset-2 animate-ping rounded-full border-2 border-[#1B3A5C]/20" style="animation-duration: 1.5s"></div>
        </div>
        <div class="mb-4 h-2 w-full max-w-[300px] overflow-hidden rounded-full bg-[#E5E7EB]">
          <div class="h-full rounded-full bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-500 ease-out" :style="{ width: loadingPercent + '%' }"></div>
        </div>
        <p role="status" class="text-[14px] font-medium text-[#555]">{{ loadingSteps[loadingIndex] || '分析完成！' }}</p>
        <p class="mt-2 text-[12px] text-[#6E6E6E]">{{ loadingPercent }}%</p>
      </div>

      <template v-else>
        <div class="flex items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4 md:px-7 md:py-5">
          <div class="min-w-0">
            <h2 class="text-[17px] font-bold text-[#111]"><span aria-hidden="true">{{ quiz.icon }}</span> {{ quiz.title }}</h2>
            <p v-if="phase === 'quiz'" class="mt-0.5 text-[12px] text-[#666]">{{ progress.text }}</p>
          </div>
          <button type="button" aria-label="關閉" class="flex size-9 shrink-0 items-center justify-center rounded-full text-[#6E6E6E] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]" @click="leave">
            <i class="fa-solid fa-xmark text-[18px]"></i>
          </button>
        </div>

        <slot v-if="phase === 'result'" name="result" />

        <template v-else-if="step">
          <div class="h-1 shrink-0 bg-[#E5E7EB]">
            <div class="h-full rounded-r bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-500" :style="{ width: progress.percent + '%' }"></div>
          </div>

          <div :key="step.id" class="flex-1 overflow-y-auto px-5 py-6 md:px-7">
            <p v-if="step.no" class="mb-2 flex items-center gap-2 text-[12px] text-[#666]">
              <span class="rounded bg-[#EEF2F7] px-2 py-0.5 text-[11px] font-bold text-[#1B3A5C]">第 {{ step.no }} 題</span>（{{ step.of }}）
            </p>
            <h3 ref="heading" tabindex="-1" class="break-words text-[15px] font-bold leading-relaxed text-[#111] outline-none!">{{ step.title }}</h3>
            <p v-if="step.subtitle" class="mt-1 text-[13px] text-[#666]">{{ step.subtitle }}</p>
            <div class="mt-5 flex flex-col gap-2">
              <button v-for="o in step.options" :key="o.value" type="button" :aria-pressed="isSelected(o)" @click="select(o)"
                class="flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[14px] font-medium transition-all duration-150 md:px-5 md:py-4"
                :class="isSelected(o) ? 'border-[#1B3A5C] bg-[#EEF2F7] text-[#1B3A5C] shadow-sm' : 'border-[#E4E6EA] bg-white text-[#333] hover:border-[#C5CAD3] hover:bg-[#FAFBFC]'">
                <span v-if="step.multiple || step.lettered" class="flex size-5 shrink-0 items-center justify-center border-2 text-[11px] font-bold transition-colors"
                  :class="[step.multiple ? 'rounded' : 'rounded-full', isSelected(o) ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#D1D5DB] text-[#666]']">
                  <template v-if="step.lettered">{{ o.mark || o.value.toUpperCase() }}</template>
                  <i v-else-if="isSelected(o)" class="fa-solid fa-check text-[10px]"></i>
                </span>
                <span v-if="o.icon" class="text-lg">{{ o.icon }}</span>
                <span class="min-w-0 break-words">{{ o.label }}</span>
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-4 md:px-7">
            <button type="button" :class="index === 0 && 'invisible'" class="min-h-10 rounded-lg border border-[#E4E6EA] px-4 text-[13px] font-medium text-[#555] transition-colors hover:bg-[#F3F4F6]" @click="go(index - 1)">← 上一題</button>
            <button type="button" :disabled="!canGoNext" class="min-h-10 rounded-lg bg-[#1B3A5C] px-5 text-[13px] font-semibold text-white transition-all duration-200 enabled:hover:-translate-y-0.5 enabled:hover:bg-[#17314d] enabled:hover:shadow-lg enabled:active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40" @click="next">{{ isLast ? '查看結果' : '下一題 →' }}</button>
          </div>
        </template>
      </template>
    </div>

    <Transition name="page">
      <ConfirmDialog v-if="leaving" tone="warn" title="先離開測驗？" :body="`已經回答的 ${answered} 題不會保留，下次要從頭開始。`" cancel="繼續作答" action="離開" @cancel="leaving = false" @confirm="emit('close')" />
    </Transition>
  </div>
</template>
