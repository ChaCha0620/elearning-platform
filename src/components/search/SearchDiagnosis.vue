<script>
/* 看完課程再回到同一個搜尋結果時，不必重新作答 */
let remembered = null
</script>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getQuiz, isAnswered, rankItems } from '../../utils/diagnosis.js'
import StepLine from '../common/StepLine.vue'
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
  <div v-if="phase === 'idle'" class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-paper px-5 py-4">
    <p><b>不確定選哪一門？</b>回答幾個問題，從這 {{ courses.length }} 門課中找出最適合的。</p>
    <button ref="startButton" type="button" class="btn" @click="startQuiz">開始診斷</button>
  </div>

  <!-- 測驗視窗 -->
  <Teleport to="body">
    <Transition name="page">
      <div v-if="phase === 'quiz'" class="overlay z-50" @click.self="cancel">
        <div ref="dialog" role="dialog" aria-modal="true" :aria-label="quiz.title" class="dialog flex max-h-[calc(100dvh-32px)] max-w-[600px] flex-col">
          <template v-if="step">
            <div class="flex items-center justify-between py-3 pl-6 pr-3">
              <p class="text-ink-2">{{ quiz.title }}・{{ currentStep + 1 }} / {{ steps.length }}</p>
              <button type="button" aria-label="關閉" class="icon-btn" @click="cancel"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="flex-1 overflow-y-auto px-6 pb-6">
              <StepLine :total="steps.length" :current="currentStep" />
              <h2 class="mt-6 text-h2">{{ step.title }}</h2>
              <p v-if="step.subtitle" class="mt-1 text-ink-2">{{ step.subtitle }}</p>
              <div class="mt-5 grid gap-2.5">
                <button v-for="o in step.options" :key="o.value" type="button" class="choice" :aria-pressed="isSelected(o)" @click="select(o)">
                  <b v-if="step.lettered" class="font-title">{{ o.value.toUpperCase() }}</b>
                  <i v-else-if="step.multiple" :class="isSelected(o) ? 'fa-solid fa-square-check' : 'fa-regular fa-square'"></i>
                  {{ o.label }}
                </button>
              </div>
            </div>
            <div class="flex items-center justify-between border-t border-line px-6 py-3">
              <button type="button" class="btn btn-ghost" :class="currentStep === 0 && 'invisible'" @click="goTo(currentStep - 1)">上一題</button>
              <button type="button" class="btn" :disabled="!canGoNext" @click="nextStep">{{ isLast ? '查看結果' : '下一題' }}</button>
            </div>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 結果 -->
  <section v-if="phase === 'result' && result" ref="panel" class="rounded-xl bg-sun-soft px-5 py-5 md:px-6">
    <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div>
        <h2 class="text-h3">{{ topPick ? `最推薦：${topPick.title}` : '這些課程你都已經擁有了' }}</h2>
        <p v-if="topPick?.reasons.length">{{ topPick.reasons.join('、') }}</p>
        <p class="mt-1 text-ink-2">
          <template v-if="result.type === 'css'">你答對了 {{ result.correct }} / {{ result.total }} 題，CSS 程度為：<b class="text-ink">{{ result.levelLabel }}</b>。</template>
          <template v-if="topPick">課程已依符合度由高到低排列。</template><template v-else>換個關鍵字找新課程吧。</template>
        </p>
      </div>
      <button type="button" class="link" @click="reset">重新測驗</button>
    </div>

    <template v-if="result.type === 'css'">
      <button type="button" class="link mt-3" :aria-expanded="showReview" @click="showReview = !showReview">{{ showReview ? '收起答題詳情' : '查看答題詳情' }}</button>
      <ol v-if="showReview" class="mt-3 divide-y divide-ink/15">
        <li v-for="(d, i) in result.details" :key="i" class="py-3">
          <p class="font-bold">{{ i + 1 }}. {{ d.question }}</p>
          <p><span :class="d.isCorrect ? 'text-ok' : 'text-bad'">{{ d.isCorrect ? '答對' : `答錯，正確答案是 ${d.correctAnswer.toUpperCase()}` }}</span>。{{ d.explanation }}</p>
        </li>
      </ol>
    </template>
  </section>
</template>
