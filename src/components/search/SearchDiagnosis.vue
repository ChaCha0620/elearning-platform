<script>
/* 看完課程再回到同一個搜尋結果時，不必重新作答 */
let remembered = null
</script>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getQuiz, isAnswered, rankItems } from '../../utils/diagnosis.js'
import { useDialog } from '../../composables/useDialog.js'
import { useLearningStore } from '../../stores/learning.js'

const props = defineProps({
  keyword: { type: String, default: '' },
  courses: { type: Array, default: () => [] },
  /** 從首頁選主題進來時直接開始 */
  autoStart: { type: Boolean, default: false }
})

const emit = defineEmits(['result', 'done'])
const learning = useLearningStore()

const phase = ref('idle') // idle → quiz → result
const panel = ref(null)
const dialog = ref(null)
const startButton = ref(null)
const quiz = ref(null)
const answers = ref({})
const currentStep = ref(0)
const result = ref(null)
const showReview = ref(false)

const steps = computed(() => quiz.value?.steps(answers.value) || [])
const step = computed(() => steps.value[currentStep.value])
const canGoNext = computed(() => Boolean(step.value) && isAnswered(step.value, answers.value))
const isLast = computed(() => currentStep.value === steps.value.length - 1)

function startQuiz() {
  quiz.value = getQuiz(props.keyword, props.courses)
  currentStep.value = 0
  answers.value = {}
  phase.value = 'quiz'
}

let advanceTimer = null
function select(option) {
  clearTimeout(advanceTimer)
  const { id, multiple, resets = [] } = step.value
  if (multiple) {
    const chosen = answers.value[id] || []
    answers.value[id] = chosen.includes(option.value)
      ? chosen.filter((v) => v !== option.value)
      : [...chosen, option.value]
    return
  }
  /* 換了領域，先前選的技能選項就不再適用 */
  if (answers.value[id] !== option.value) resets.forEach((key) => delete answers.value[key])
  answers.value[id] = option.value
  /* 單選題選完就往下，最後一題留給使用者自己送出 */
  if (!isLast.value) advanceTimer = setTimeout(() => { currentStep.value++ }, 220)
}

function isSelected(option) {
  const value = answers.value[step.value.id]
  return step.value.multiple ? Boolean(value?.includes(option.value)) : value === option.value
}

function goTo(index) {
  clearTimeout(advanceTimer)
  currentStep.value = index
}

function nextStep() {
  if (!isLast.value) return goTo(currentStep.value + 1)
  remembered = { keyword: props.keyword, answers: { ...answers.value } }
  showResult()
  emit('done')
  nextTick(() => panel.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}

function showResult() {
  result.value = { type: quiz.value.type, ...quiz.value.diagnose(answers.value, props.courses) }
  result.value.items = rankItems(result.value.items, learning.enrolledIds)
  phase.value = 'result'
  emit('result', result.value)
}

function reset() {
  clearTimeout(advanceTimer)
  remembered = null
  phase.value = 'idle'
  result.value = null
  showReview.value = false
  emit('result', null)
}

/* 中途關閉：答案清掉，焦點回到開始的按鈕 */
function cancel() {
  reset()
  nextTick(() => startButton.value?.focus({ preventScroll: true }))
}
useDialog(dialog, cancel)

watch(() => props.keyword, reset)
/* 改了篩選條件就用同一組答案重算，新出現的課程也會有符合度 */
watch(() => props.courses, () => {
  if (phase.value === 'result') showResult()
})
onMounted(() => {
  if (remembered?.keyword === props.keyword && props.courses.length) {
    quiz.value = getQuiz(props.keyword, props.courses)
    answers.value = remembered.answers
    showResult()
  } else if (props.autoStart) startQuiz()
})
onBeforeUnmount(() => {
  clearTimeout(advanceTimer)
  emit('result', null)
})

const topPick = computed(() => {
  const item = result.value?.items.find((i) => i.isTop)
  return item && { ...item, title: props.courses.find((c) => c.id === item.courseId)?.title }
})
</script>

<template>
  <!-- 邀請 -->
  <button v-if="phase === 'idle'" ref="startButton" type="button" @click="startQuiz"
    class="relative block w-full overflow-hidden rounded-2xl border border-dashed border-[#C5CAD3] bg-white px-5 py-4 text-left transition-all duration-200 hover:border-[#1B3A5C]/40 hover:shadow-md md:px-6">
    <span class="flex flex-wrap items-center justify-between gap-4">
      <span class="flex items-center gap-4">
        <span class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#E8EFF7] text-[18px] text-[#3672B5]"><i class="fa-solid fa-compass"></i></span>
        <span>
          <span class="block text-[15px] font-bold text-[#111]">不確定哪門課最適合自己？</span>
          <span class="mt-0.5 block text-[13px] text-[#666]">回答幾個問題，從這 {{ courses.length }} 門課中找出最適合的</span>
        </span>
      </span>
      <span class="shrink-0 rounded-lg bg-[#3672B5] px-5 py-2.5 text-[13px] font-semibold text-white">開始診斷</span>
    </span>
  </button>

  <!-- 測驗視窗 -->
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0"
      enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100"
      leave-to-class="opacity-0">
      <div v-if="phase === 'quiz'"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        @click.self="cancel">
        <div ref="dialog" role="dialog" aria-modal="true" :aria-label="quiz.title"
          class="relative flex max-h-[90vh] w-full max-w-[580px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

          <template v-if="step">
            <div class="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4 md:px-7 md:py-5">
              <div>
                <h2 class="text-[17px] font-bold text-[#111]">{{ quiz.title }}</h2>
                <p class="mt-0.5 text-[12px] text-[#5F6673]">步驟 {{ currentStep + 1 }} / {{ steps.length }}</p>
              </div>
              <button type="button" aria-label="關閉" @click="cancel"
                class="flex size-8 items-center justify-center rounded-full text-[#5F6673] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]">
                <i class="fa-solid fa-xmark text-[18px]"></i>
              </button>
            </div>

            <div class="h-1 shrink-0 bg-[#E5E7EB]">
              <div class="h-full rounded-r bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-500"
                :style="{ width: ((currentStep + 1) / steps.length * 100) + '%' }"></div>
            </div>

            <div class="flex-1 overflow-y-auto px-5 py-6 md:px-7">
              <h3 class="text-[15px] font-bold leading-relaxed text-[#111]">{{ step.title }}</h3>
              <p v-if="step.subtitle" class="mt-1 text-[13px] text-[#5F6673]">{{ step.subtitle }}</p>
              <div class="mt-5 flex flex-col gap-2">
                <button v-for="o in step.options" :key="o.value" type="button" :aria-pressed="isSelected(o)"
                  @click="select(o)"
                  class="flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[14px] font-medium transition-all duration-150 md:px-5 md:py-4"
                  :class="isSelected(o) ? 'border-[#1B3A5C] bg-[#EEF2F7] text-[#1B3A5C] shadow-sm' : 'border-[#E4E6EA] bg-white text-[#333] hover:border-[#C5CAD3] hover:bg-[#FAFBFC]'">
                  <span v-if="step.multiple || step.lettered"
                    class="flex size-5 shrink-0 items-center justify-center border-2 text-[11px] font-bold transition-colors"
                    :class="[
                      step.multiple ? 'rounded' : 'rounded-full',
                      isSelected(o) ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#D1D5DB] text-[#5F6673]'
                    ]">
                    <template v-if="step.lettered">{{ o.value.toUpperCase() }}</template>
                    <i v-else-if="isSelected(o)" class="fa-solid fa-check text-[11px]"></i>
                  </span>
                  <span v-if="o.icon" class="text-lg">{{ o.icon }}</span>
                  {{ o.label }}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-4 md:px-7">
              <button type="button" :class="currentStep === 0 && 'invisible'" @click="goTo(currentStep - 1)"
                class="rounded-lg border border-[#E4E6EA] px-4 py-2 text-[13px] font-medium text-[#555] transition-colors hover:bg-[#F3F4F6]">
                ← 上一題
              </button>
              <button type="button" @click="nextStep" :disabled="!canGoNext"
                class="rounded-lg bg-[#3672B5] px-5 py-2 text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[#2D5F97] disabled:cursor-not-allowed disabled:opacity-30">
                {{ isLast ? '查看結果' : '下一題 →' }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 結果 -->
  <div v-if="phase === 'result' && result" ref="panel"
    class="overflow-hidden rounded-2xl border border-[#D4EFDF] bg-gradient-to-r from-[#EAFAF1] to-[#F0FDF4]">
    <div class="flex flex-wrap items-start justify-between gap-3 px-5 py-5 md:px-7 md:py-6">
      <div class="flex min-w-0 items-center gap-3">
        <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1A5C3A]/10 text-xl">🎉</div>
        <div>
          <p class="text-[16px] font-bold text-[#1A5C3A]">診斷完成！</p>
          <p v-if="result.type === 'css'" class="mt-0.5 text-[13px] text-[#555]">
            你答對了 <span class="font-bold text-[#1B3A5C]">{{ result.correct }}</span> / {{ result.total }} 題，CSS 程度為：
            <span class="font-bold" :class="result.levelColor">{{ result.levelLabel }}</span>
          </p>
          <p v-else class="mt-0.5 text-[13px] text-[#555]">已依你的答案標註每門課的符合度，由高到低排列</p>
        </div>
      </div>
      <button type="button" @click="reset"
        class="shrink-0 rounded-lg border border-[#D4EFDF] bg-white px-4 py-2 text-[12px] font-medium text-[#1A5C3A] transition-colors hover:bg-[#EAFAF1]">
        重新測驗
      </button>
    </div>

    <div v-if="result.type === 'css'" class="border-t border-[#D4EFDF]/60 px-5 pb-5 md:px-7">
      <button type="button" @click="showReview = !showReview" :aria-expanded="showReview"
        class="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-[#1A5C3A] transition-colors hover:text-[#155D33]">
        <i class="fa-solid fa-chevron-down text-[11px] transition-transform duration-200"
          :class="showReview ? 'rotate-180' : ''"></i>
        {{ showReview ? '收起答題詳情' : '查看答題詳情' }}
      </button>
      <div v-if="showReview" class="mt-3 space-y-3">
        <div v-for="(d, i) in result.details" :key="i" class="flex items-start gap-2 rounded-xl border px-4 py-3"
          :class="d.isCorrect ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#FECACA] bg-[#FEF2F2]'">
          <span class="mt-0.5 text-[13px]">{{ d.isCorrect ? '✅' : '❌' }}</span>
          <div class="flex-1">
            <p class="text-[12px] font-medium text-[#333]">{{ i + 1 }}. {{ d.question }}</p>
            <p v-if="!d.isCorrect" class="mt-1 text-[11px] text-[#5F6673]">
              正確答案：<span class="font-bold text-[#1A5C3A]">{{ d.correctAnswer.toUpperCase() }}</span>
            </p>
            <p class="mt-1 text-[11px] text-[#666]">💡 {{ d.explanation }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="border-t border-[#D4EFDF]/60 bg-white/60 px-5 py-4 md:px-7">
      <p v-if="topPick" class="text-[13px] text-[#333]">
        <span class="font-bold text-[#1A5C3A]">🏆 最推薦：{{ topPick.title }}</span>
        <span v-if="topPick.reasons.length" class="text-[#666]">（{{ topPick.reasons.join('、') }}）</span>
      </p>
      <p v-else class="text-[13px] text-[#555]">這些課程你都已經擁有了，換個關鍵字找新課程吧</p>
    </div>
  </div>
</template>
