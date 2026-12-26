<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import CareerResult from './CareerResult.vue'
import CareerSelect from './CareerSelect.vue'
import QuizQuestion from './QuizQuestion.vue'
import DotTrack from '../common/DotTrack.vue'
import { useCart } from '../../composables/useCart.js'
import { useDialog } from '../../composables/useDialog.js'
import { useToast } from '../../composables/useToast.js'
import { quizQuestions as questions } from '../../data/careerQuiz.js'
import { useProfileStore } from '../../stores/profile.js'
import { answeredCount, isQuizComplete, prefsFromCareer, rankCareers } from '../../utils/careerQuiz.js'
import { focusOn } from '../../utils/focus.js'

const emit = defineEmits(['close'])
const router = useRouter()
const { cartCount } = useCart()
const { toast, dismissGroup } = useToast()
dismissGroup('quiz')
const profile = useProfileStore()

const allSteps = ['背景', '技能', '性向', '分析', '推薦']
const total = questions.length

/* 作答隨時存檔：中途離開可以接著答，做完的結果與選定的方向也能回來看 */
const answers = ref({ ...profile.quiz?.answers })
const finished = isQuizComplete(answers.value)
const firstEmpty = questions.findIndex((_, i) => !answers.value[i]?.length)
const index = ref(finished ? total - 1 : Math.max(0, firstEmpty))
const picked = ref(profile.quiz?.picked || null)
const view = ref(!finished ? 'quiz' : picked.value ? 'result' : 'select') // quiz → select → result
const slide = ref('slide-next')
const main = ref(null)

function save(extra = {}) {
  profile.quiz = { answers: { ...answers.value }, done: isQuizComplete(answers.value), picked: picked.value, at: new Date().toISOString(), ...extra }
}

const careers = computed(() => rankCareers(answers.value))
const career = computed(() => careers.value.find((c) => c.key === picked.value) || careers.value[0])

const question = computed(() => questions[index.value])
const activeStep = computed(() => ({ quiz: question.value.stage, select: 3, result: 4 })[view.value])
/* 前三個階段一題一個點，分析與推薦各一個 */
const groups = computed(() => allSteps.map((_, i) => {
  const mine = questions.map((q, n) => (q.stage === i ? n : -1)).filter((n) => n >= 0)
  if (!mine.length) return { total: 1, done: Number(activeStep.value > i) }
  return { total: mine.length, done: view.value === 'quiz' ? mine.filter((n) => n < index.value).length : mine.length }
}))
const canProceed = computed(() => Boolean(answers.value[index.value]?.length))

/* 單選題點了就到下一題，留一點時間看到選了哪個；用鍵盤選、或最後一題，還是自己按 */
const AUTO_NEXT = 450
let timer = 0
onBeforeUnmount(() => clearTimeout(timer))

function select(value, byPointer) {
  const i = index.value
  if (question.value.type === 'multi') {
    const list = answers.value[i] || []
    answers.value[i] = list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
  } else {
    answers.value[i] = value
    clearTimeout(timer)
    if (byPointer && i < total - 1) timer = setTimeout(next, AUTO_NEXT)
  }
  /* 改了答案，之前選的方向就不一定適合 */
  picked.value = null
  save()
}

/* 換題、換頁後從最上面開始看，焦點放到新的標題，螢幕報讀器會接著念 */
function toTop() {
  nextTick(() => {
    main.value?.scrollTo({ top: 0 })
    setTimeout(() => focusOn(main.value?.querySelector('h2')), 380)
  })
}
function next() {
  clearTimeout(timer)
  if (!canProceed.value) return
  if (index.value < total - 1) {
    slide.value = 'slide-next'
    index.value++
  } else {
    picked.value = careers.value[0].key
    view.value = 'select'
  }
  toTop()
}
function prev() {
  clearTimeout(timer)
  slide.value = 'slide-prev'
  index.value--
  toTop()
}

/* 選定方向：結果直接變成選課條件，之後每門課的適配度都會用到 */
function explore() {
  if (!profile.prefs?.domains?.includes(picked.value)) {
    profile.applyDiagnosis({ prefs: { ...prefsFromCareer(answers.value, picked.value), hours: profile.prefs?.hours }, assume: true })
  }
  save()
  view.value = 'result'
  toTop()
}
function backTo(target) {
  view.value = target
  if (target === 'quiz') index.value = total - 1
  toTop()
}
function restart() {
  const before = { answers: { ...answers.value }, picked: picked.value, view: view.value }
  answers.value = {}
  picked.value = null
  profile.quiz = null
  index.value = 0
  view.value = 'quiz'
  toTop()
  toast('已重新開始測驗', { action: '復原', onAction: () => bringBack(before), group: 'quiz' })
}
/* 按錯重新測驗：答案、選的方向和停留的畫面都放回來；視窗已經關了就只還原資料 */
function bringBack(before) {
  clearTimeout(timer)
  answers.value = before.answers
  picked.value = before.picked
  save()
  index.value = total - 1
  view.value = before.view
  toTop()
}

/* 答案一直都有存，離開不用再問一次，說一聲下次可以接著答就好 */
function leave() {
  clearTimeout(timer)
  const count = answeredCount(answers.value)
  if (view.value === 'quiz' && count) toast(`已經答的 ${count} 題幫你留著，下次可以接著答`, { group: 'quiz' })
  emit('close')
}

const root = ref(null)
useDialog(root, leave, { inUrl: true })
</script>

<template>
  <div ref="root" role="dialog" aria-modal="true" aria-label="斜槓潛力測驗" class="fixed inset-0 z-[100] flex flex-col bg-[#F1EAFF] outline-none [--c:#7C3AED] [--deep:#5320AC]">
    <!-- ═══ 頁首：五個階段連成一條線，禮貌貓走到哪一題就坐在哪裡 ═══ -->
    <header class="relative z-10 shrink-0 bg-white shadow-sm">
      <div class="mx-auto grid max-w-[1240px] grid-cols-[1fr_auto] items-center gap-x-8 px-4 pb-3 pt-2.5 md:px-8 lg:grid-cols-[190px_minmax(0,1fr)_190px] lg:pb-3.5 lg:pt-3">
        <button type="button" aria-label="離開測驗，回到首頁" class="flex items-center gap-2 justify-self-start transition-opacity hover:opacity-70" @click="leave">
          <img src="/image.png" alt="" class="h-9 w-auto" />
          <span class="font-display text-[20px] text-ink">學易點<span class="text-brand">.</span></span>
        </button>

        <div class="max-lg:order-last max-lg:col-span-2 max-lg:mt-2.5 max-lg:[&_.cat]:hidden lg:pt-10">
          <DotTrack :groups="groups" color="var(--c)" :size="13" cat aria-hidden="true" />
          <ol aria-label="測驗步驟" class="mt-1 flex gap-1.5">
            <li v-for="(label, i) in allSteps" :key="label" class="min-w-0 text-center text-[13px] transition-colors duration-300" :style="{ flex: `${groups[i].total} 1 0` }" :class="activeStep === i ? 'font-semibold text-(--deep)' : 'text-mute'" :aria-current="activeStep === i ? 'step' : undefined">{{ label }}</li>
          </ol>
        </div>

        <div class="flex items-center gap-1 justify-self-end">
          <span class="mr-1.5 whitespace-nowrap font-display text-[15px] text-ink">{{ { quiz: `第 ${index + 1} / ${total} 題`, select: '分析完成', result: '個人化推薦' }[view] }}</span>
          <button type="button" :aria-label="`購物車，${cartCount} 門課`" class="icon-btn relative" @click="router.push({ name: 'checkout' })">
            <AppIcon name="bag" class="text-[22px]" />
            <span v-if="cartCount" class="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[12px] font-semibold text-ink">{{ cartCount }}</span>
          </button>
          <button type="button" aria-label="關閉" class="icon-btn" @click="leave"><AppIcon name="x" /></button>
        </div>
      </div>
    </header>

    <!-- ═══ 內容 ═══ -->
    <div ref="main" class="relative flex-1 overflow-y-auto overflow-x-hidden">
      <Transition name="view-fade" mode="out-in">
        <div v-if="view === 'quiz'" key="quiz" class="grid min-h-full items-center">
          <Transition :name="slide" mode="out-in">
            <QuizQuestion :key="index" :question="question" :answer="answers[index]" class="mx-auto w-full max-w-[1060px] px-4 py-5 md:px-10 md:py-8" @select="select" />
          </Transition>
        </div>
        <CareerSelect v-else-if="view === 'select'" key="select" :careers="careers" :picked="career.key" class="mx-auto w-full max-w-[980px] px-4 py-8 md:px-10" @pick="picked = $event" @explore="explore" />
        <CareerResult v-else key="result" :career="career" :answers="answers" class="mx-auto w-full max-w-[1060px] px-4 py-6 md:px-10 md:py-10" @back="backTo('select')" @restart="restart" @close="emit('close')" />
      </Transition>
    </div>

    <!-- ═══ 頁尾 ═══ -->
    <footer v-if="view !== 'result'" class="relative z-10 shrink-0 bg-white shadow-[0_-2px_12px_-6px_rgb(16_35_61/0.16)]">
      <div class="mx-auto flex w-full max-w-[1060px] items-center justify-between px-4 pb-2.5 pt-3.5 md:px-10">
        <template v-if="view === 'quiz'">
          <button v-if="index" type="button" class="btn btn-ghost" @click="prev"><AppIcon name="arrow-left" />上一題</button>
          <button v-else type="button" class="btn btn-ghost" @click="leave"><AppIcon name="house-simple" />回首頁</button>
          <button type="button" :disabled="!canProceed" class="btn btn-lg" :class="canProceed && '[--edge:var(--deep)] [--face:var(--c)]'" @click="next">
            <template v-if="index < total - 1">下一題<AppIcon name="arrow-right" /></template>
            <template v-else><AppIcon name="sparkle-fill" />分析結果</template>
          </button>
        </template>
        <template v-else>
          <button type="button" class="btn btn-ghost" @click="backTo('quiz')"><AppIcon name="arrow-left" />返回測驗</button>
          <button type="button" class="btn btn-ghost" @click="restart"><AppIcon name="arrow-counter-clockwise" />重新測驗</button>
        </template>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.view-fade-enter-active { transition: all 0.5s var(--ease-out); }
.view-fade-leave-active { transition: all 0.2s ease; }
.view-fade-enter-from { opacity: 0; transform: translateY(32px); }
.view-fade-leave-to { opacity: 0; transform: translateY(-12px); }

.slide-next-enter-active, .slide-prev-enter-active { transition: opacity 0.25s ease, transform 0.45s var(--ease-out); }
.slide-next-leave-active, .slide-prev-leave-active { transition: opacity 0.16s ease, transform 0.18s ease-in; }
.slide-next-enter-from, .slide-prev-leave-to { opacity: 0; transform: translateX(70px); }
.slide-next-leave-to, .slide-prev-enter-from { opacity: 0; transform: translateX(-70px); }
</style>
