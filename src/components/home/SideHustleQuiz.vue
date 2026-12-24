<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import CareerResult from './CareerResult.vue'
import CareerSelect from './CareerSelect.vue'
import QuizQuestion from './QuizQuestion.vue'
import ConfirmDialog from '../common/ConfirmDialog.vue'
import { useCart } from '../../composables/useCart.js'
import { useDialog } from '../../composables/useDialog.js'
import { quizQuestions as questions } from '../../data/careerQuiz.js'
import { useProfileStore } from '../../stores/profile.js'
import { isQuizComplete, prefsFromCareer, rankCareers } from '../../utils/careerQuiz.js'
import { focusOn } from '../../utils/focus.js'

const emit = defineEmits(['close'])
const router = useRouter()
const { cartCount } = useCart()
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
const confirming = ref(false)
const main = ref(null)

function save(extra = {}) {
  profile.quiz = { answers: { ...answers.value }, done: isQuizComplete(answers.value), picked: picked.value, at: new Date().toISOString(), ...extra }
}

const careers = computed(() => rankCareers(answers.value))
const career = computed(() => careers.value.find((c) => c.key === picked.value) || careers.value[0])

const question = computed(() => questions[index.value])
const activeStep = computed(() => ({ quiz: question.value.stage, select: 3, result: 4 })[view.value])
const stage = computed(() => {
  const list = questions.filter((q) => q.stage === question.value.stage)
  const current = list.indexOf(question.value) + 1
  return { current, total: list.length, percent: Math.round((current / list.length) * 100) }
})
const percent = computed(() => Math.round((index.value / total) * 100))
const canProceed = computed(() => Boolean(answers.value[index.value]?.length))

function select(value) {
  const i = index.value
  if (question.value.type === 'multi') {
    const list = answers.value[i] || []
    answers.value[i] = list.includes(value) ? list.filter((v) => v !== value) : [...list, value]
  } else {
    answers.value[i] = value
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
  answers.value = {}
  picked.value = null
  profile.quiz = null
  index.value = 0
  view.value = 'quiz'
  toTop()
}

const answered = computed(() => questions.filter((_, i) => answers.value[i]?.length).length)
function leave() {
  if (view.value === 'quiz' && answered.value) confirming.value = true
  else emit('close')
}

const root = ref(null)
useDialog(root, leave, { inUrl: true })
</script>

<template>
  <Teleport to="body">
    <div ref="root" role="dialog" aria-modal="true" aria-label="斜槓潛力測驗" class="fixed inset-0 z-[100] flex flex-col bg-[#F8F9FA] outline-none">
      <!-- ═══ 頁首：五個階段 ═══ -->
      <header class="shrink-0 border-b border-[#E4E6EA] bg-white">
        <div class="flex items-center gap-3 px-4 py-3 md:gap-6 md:px-10 md:py-4">
          <button type="button" aria-label="離開測驗，回到首頁" class="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-70" @click="leave">
            <img src="/image.png" alt="" class="h-8 w-auto" />
            <span class="text-[18px] font-black tracking-tight text-[#1B3A5C]">學易點.</span>
          </button>
          <div class="mx-2 hidden h-5 w-px bg-[#E4E6EA] lg:block"></div>

          <ol aria-label="測驗步驟" class="hidden items-center gap-1 lg:flex">
            <li v-for="(label, i) in allSteps" :key="label" class="flex items-center gap-1" :aria-current="activeStep === i ? 'step' : undefined">
              <span class="flex items-center gap-2 px-2 py-1">
                <span class="grid size-[22px] place-items-center rounded-full text-[11px] font-bold transition-all duration-300" :class="activeStep >= i ? 'bg-[#1B3A5C] text-white' : 'bg-[#E4E6EA] text-[#666]'">
                  <i v-if="activeStep > i" class="fa-solid fa-check text-[10px]"></i><template v-else>0{{ i + 1 }}</template>
                </span>
                <span class="text-[13px] font-medium transition-colors duration-300" :class="activeStep >= i ? 'text-[#333]' : 'text-[#6E6E6E]'">{{ label }}</span>
              </span>
              <i v-if="i < allSteps.length - 1" class="fa-solid fa-chevron-right text-[10px] text-[#CCC]"></i>
            </li>
          </ol>

          <div class="ml-auto flex items-center gap-3">
            <template v-if="view === 'quiz'">
              <span class="text-[12px] text-[#666]">第 {{ index + 1 }} / {{ total }} 題</span>
              <div class="h-[3px] w-20 rounded-full bg-[#E4E6EA] max-sm:hidden"><div class="h-full rounded-full bg-[#1B3A5C] transition-all duration-500" :style="{ width: percent + '%' }"></div></div>
              <span class="text-[12px] font-medium text-[#1B3A5C] max-sm:hidden">{{ percent }}%</span>
            </template>
            <span v-else-if="view === 'select'" class="text-[12px] font-semibold text-[#1B3A5C]"><i class="fa-solid fa-dna mr-1"></i> 分析完成</span>
            <span v-else class="text-[12px] font-semibold text-[#1B3A5C]"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i> 個人化推薦</span>

            <div class="ml-1 h-5 w-px bg-[#E4E6EA] md:ml-3"></div>
            <button type="button" :aria-label="`購物車，${cartCount} 門課`" class="relative grid size-10 place-items-center rounded-lg text-[#1B3A5C] transition-all duration-200 hover:bg-[#F0F2F5]" @click="router.push({ name: 'checkout' })">
              <i class="fa-solid fa-bag-shopping text-[20px]"></i>
              <span v-if="cartCount" class="absolute -right-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full bg-[#D93636] text-[11px] font-bold text-white">{{ cartCount }}</span>
            </button>
          </div>
        </div>

        <div v-if="view === 'quiz'" class="flex items-center gap-3 border-t border-[#F0F2F5] px-4 py-[6px] md:px-10">
          <span class="text-[12px] font-medium text-[#666]">{{ question.stageLabel }} · {{ stage.current }}/{{ stage.total }}</span>
          <div class="h-[2px] flex-1 rounded-full bg-[#E4E6EA]"><div class="h-full rounded-full bg-[#1B3A5C]/60 transition-all duration-500" :style="{ width: stage.percent + '%' }"></div></div>
          <span class="text-[12px] text-[#666]">{{ stage.percent }}% 完成</span>
        </div>
      </header>

      <!-- ═══ 內容 ═══ -->
      <main ref="main" class="flex-1 overflow-y-auto overflow-x-hidden">
        <Transition name="view-fade" mode="out-in">
          <div v-if="view === 'quiz'" key="quiz">
            <Transition :name="slide" mode="out-in">
              <QuizQuestion :key="index" :question="question" :answer="answers[index]" class="mx-auto w-full max-w-[900px] px-4 py-8 md:px-10 md:py-10" @select="select" />
            </Transition>
          </div>
          <CareerSelect v-else-if="view === 'select'" key="select" :careers="careers" :picked="career.key" class="mx-auto w-full max-w-[900px] px-4 py-8 md:px-10 md:py-10" @pick="picked = $event" @explore="explore" />
          <CareerResult v-else key="result" :career="career" class="mx-auto w-full max-w-[900px] px-4 py-8 md:px-10 md:py-10" @back="backTo('select')" @restart="restart" @close="emit('close')" />
        </Transition>
      </main>

      <!-- ═══ 頁尾 ═══ -->
      <footer v-if="view !== 'result'" class="shrink-0 border-t border-[#E4E6EA] bg-white">
        <div class="mx-auto flex w-full max-w-[900px] items-center justify-between px-4 py-3 md:px-10 md:py-4">
          <template v-if="view === 'quiz'">
            <button v-if="index" type="button" class="foot-btn" @click="prev"><i class="fa-solid fa-chevron-left text-[12px]"></i> 上一題</button>
            <button v-else type="button" class="foot-btn" @click="leave"><i class="fa-solid fa-house text-[12px]"></i> 回首頁</button>
            <button type="button" :disabled="!canProceed" @click="next"
              class="flex min-h-11 items-center gap-2 rounded-xl px-6 text-[14px] font-semibold transition-all duration-200"
              :class="canProceed ? 'bg-[#1B3A5C] text-white hover:bg-[#14304d] hover:shadow-md active:scale-95' : 'cursor-not-allowed bg-[#E4E6EA] text-[#6E6E6E]'">
              <template v-if="index < total - 1">下一題 <i class="fa-solid fa-chevron-right text-[12px]"></i></template>
              <template v-else><i class="fa-solid fa-wand-magic-sparkles text-[12px]"></i> 分析結果</template>
            </button>
          </template>
          <template v-else>
            <button type="button" class="foot-btn" @click="backTo('quiz')"><i class="fa-solid fa-chevron-left text-[12px]"></i> 返回測驗</button>
            <button type="button" class="foot-btn" @click="restart"><i class="fa-solid fa-arrow-rotate-left text-[12px]"></i> 重新測驗</button>
          </template>
        </div>
      </footer>
    </div>

    <ConfirmDialog v-if="confirming" title="確定要離開測驗嗎？" :body="`已經答了 ${answered} 題，進度會保留，下次可以從這裡接著答。`" cancel="繼續作答" action="回到首頁" tone="warn"
      @cancel="confirming = false" @confirm="emit('close')" />
  </Teleport>
</template>

<style scoped>
@reference "tailwindcss";
.foot-btn { @apply flex min-h-11 items-center gap-2 rounded-xl border border-[#D9DDE4] px-5 text-[14px] font-medium text-[#555] transition-all duration-200 hover:bg-[#F8F9FA] hover:shadow-sm; }

.view-fade-enter-active { transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
.view-fade-leave-active { transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
.view-fade-enter-from { opacity: 0; transform: translateY(24px); }
.view-fade-leave-to { opacity: 0; transform: translateY(-12px); }

.slide-next-enter-active, .slide-next-leave-active, .slide-prev-enter-active, .slide-prev-leave-active { transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1); }
.slide-next-enter-from, .slide-prev-leave-to { opacity: 0; transform: translateX(60px); }
.slide-next-leave-to, .slide-prev-enter-from { opacity: 0; transform: translateX(-60px); }
</style>
