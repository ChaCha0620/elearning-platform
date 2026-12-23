<script setup>
import { ref, computed, nextTick, onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCart } from '../../composables/useCart'
import { useToast } from '../../composables/useToast.js'
import { useProfileStore } from '../../stores/profile.js'
import { isQuizComplete, quizQuestions as questions, rankCareers } from '../../utils/careerQuiz.js'

const router = useRouter()
const emit = defineEmits(['close'])
const { addToCart, isInCart, isOwned, cartCount } = useCart()
const { toast } = useToast()
const profile = useProfileStore()

const allSteps = [
  { label: '背景' }, { label: '技能' }, { label: '性向' },
  { label: '分析' }, { label: '推薦' }
]
const totalQuestions = questions.length

/* 作答隨時存檔：中途離開可以接著答，做完的結果也能回來看 */
const answers = ref({ ...profile.quiz?.answers })
const finished = isQuizComplete(answers.value)
const firstEmpty = questions.findIndex((_, i) => !answers.value[i]?.length)
const currentView = ref(finished ? 'pathSelect' : 'quiz')
const currentQuestion = ref(finished ? totalQuestions - 1 : Math.max(0, firstEmpty))
const selectedPath = ref(0)
const slideDir = ref('slide-next')
const barsAnimated = ref(false)

function save(done = false) {
  profile.quiz = { answers: { ...answers.value }, done, at: new Date().toISOString() }
}

/* 列出適配度最高的三個方向 */
const careerPaths = computed(() =>
  rankCareers(answers.value).slice(0, 3)
    .map((p, i) => ({ ...p, tag: ['最佳配對 #1', '潛力方向 #2', '也可以考慮 #3'][i] }))
)
const currentPath = computed(() => careerPaths.value[selectedPath.value])

const currentQ = computed(() => questions[currentQuestion.value])
const activeStepIndex = computed(() =>
  ({ quiz: currentQ.value.stage, pathSelect: 3, result: 4 })[currentView.value])

const stageQuestions = computed(() => {
  const inStage = questions.filter((q) => q.stage === currentQ.value.stage)
  return { current: inStage.indexOf(currentQ.value) + 1, total: inStage.length }
})
const progressPercent = computed(() => Math.round((currentQuestion.value / totalQuestions) * 100))

function selectAnswer(qIndex, value) {
  const q = questions[qIndex]
  if (q.type === 'multi') {
    const current = answers.value[qIndex] || []
    if (current.includes(value)) answers.value[qIndex] = current.filter((v) => v !== value)
    else if (current.length < q.maxSelect) answers.value[qIndex] = [...current, value]
  } else {
    answers.value[qIndex] = value
  }
  save()
}

function isSelected(qIndex, value) {
  const ans = answers.value[qIndex]
  return Array.isArray(ans) ? ans.includes(value) : ans === value
}

const multiCount = computed(() => {
  const ans = answers.value[currentQuestion.value]
  return Array.isArray(ans) ? ans.length : 0
})
const canProceed = computed(() => Boolean(answers.value[currentQuestion.value]?.length))

function next() {
  if (!canProceed.value) return
  if (currentQuestion.value < totalQuestions - 1) {
    slideDir.value = 'slide-next'
    currentQuestion.value++
  } else {
    save(true)
    selectedPath.value = 0
    showView('pathSelect')
  }
}

function prev() {
  if (currentQuestion.value === 0) return
  slideDir.value = 'slide-prev'
  currentQuestion.value--
}

function showView(view) {
  currentView.value = view
  barsAnimated.value = false
  nextTick(() => setTimeout(() => { barsAnimated.value = true }, 400))
}

function backToQuiz() {
  currentView.value = 'quiz'
  currentQuestion.value = totalQuestions - 1
}

function restart() {
  answers.value = {}
  profile.quiz = null
  currentQuestion.value = 0
  currentView.value = 'quiz'
}

function leave() {
  if (currentView.value === 'quiz' && Object.keys(answers.value).length) toast('作答進度已保留，下次可以接著答')
  emit('close')
}

function goTo(location) {
  router.push(location)
}

function addBundleToCart() {
  currentPath.value.bundle.courses.forEach((c) => addToCart(c.id, { price: c.discounted }))
  toast('整組課程已加入購物車', { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}

/* 已擁有的課程不計價 */
const bundleToBuy = computed(() => currentPath.value.bundle.courses.filter((c) => !isOwned(c.id)))
const bundleOriginal = computed(() => bundleToBuy.value.reduce((s, c) => s + c.price, 0))
const bundlePrice = computed(() => bundleToBuy.value.reduce((s, c) => s + c.discounted, 0))
const allBundleInCart = computed(() => bundleToBuy.value.every((c) => isInCart(c.id)))

function onKey(e) {
  if (e.key === 'Escape') leave()
}
onMounted(() => {
  document.addEventListener('keydown', onKey)
  if (finished) showView('pathSelect')
})
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[100] flex flex-col bg-[#F8F9FA]">

      <!-- ═══ Top Header ═══ -->
      <header class="shrink-0 border-b border-[#E4E6EA] bg-white">
        <div class="flex items-center gap-3 px-4 py-4 md:gap-6 md:px-10">
          <button @click="leave"
            class="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-70">
            <img src="/image.png" alt="學易點 Logo" class="h-8 w-auto" />
            <span class="text-[18px] font-black tracking-tight text-[#1B3A5C]">學易點.</span>
          </button>
          <div class="mx-2 hidden h-5 w-px bg-[#E4E6EA] lg:block"></div>

          <!-- Stepper -->
          <nav aria-label="測驗步驟" class="hidden items-center gap-1 lg:flex">
            <template v-for="(step, i) in allSteps" :key="i">
              <div class="flex items-center gap-2 rounded-full px-2 py-1 transition-all duration-300"
                :class="activeStepIndex >= i ? 'opacity-100' : 'opacity-40'">
                <span
                  class="flex size-[22px] items-center justify-center rounded-full text-[11px] font-bold transition-all duration-300"
                  :class="activeStepIndex > i ? 'bg-[#1B3A5C] text-white' : activeStepIndex === i ? 'bg-[#1B3A5C] text-white' : 'bg-[#E4E6EA] text-[#999]'">
                  <i v-if="activeStepIndex > i" class="fa-solid fa-check text-[10px]"></i>
                  <template v-else>{{ String(i + 1).padStart(2, '0') }}</template>
                </span>
                <span class="text-[13px] font-medium transition-colors duration-300"
                  :class="activeStepIndex >= i ? 'text-[#333]' : 'text-[#999]'">{{ step.label }}</span>
              </div>
              <i v-if="i < allSteps.length - 1" class="fa-solid fa-chevron-right text-[10px] text-[#CCC]"></i>
            </template>
          </nav>

          <div class="ml-auto flex items-center gap-3">
            <template v-if="currentView === 'quiz'">
              <span class="text-[12px] text-[#999]">第 {{ currentQuestion + 1 }} / {{ totalQuestions }} 題</span>
              <div class="h-[3px] w-20 rounded-full bg-[#E4E6EA]">
                <div class="h-full rounded-full bg-[#1B3A5C] transition-all duration-500"
                  :style="{ width: progressPercent + '%' }"></div>
              </div>
              <span class="text-[12px] font-medium text-[#1B3A5C]">{{ progressPercent }}%</span>
            </template>
            <span v-else-if="currentView === 'pathSelect'" class="text-[12px] font-semibold text-[#1B3A5C]">
              <i class="fa-solid fa-dna mr-1"></i> 分析完成
            </span>
            <span v-else class="text-[12px] font-semibold text-[#1B3A5C]">
              <i class="fa-solid fa-sparkles mr-1"></i> 個人化推薦
            </span>

            <div class="ml-3 h-5 w-px bg-[#E4E6EA]"></div>
            <button @click="goTo({ name: 'checkout' })"
              class="relative flex size-9 items-center justify-center rounded-lg text-[#1B3A5C] transition-all duration-200 hover:bg-[#F0F2F5] hover:text-[#2d5f97]"
              title="購物車">
              <i class="fa-solid fa-bag-shopping text-[20px]"></i>
              <span v-if="cartCount > 0"
                class="absolute -right-1 -top-1 flex size-[18px] items-center justify-center rounded-full bg-[#E74C3C] text-[10px] font-bold text-white shadow-sm">{{
                  cartCount }}</span>
            </button>
          </div>
        </div>

        <!-- Sub-progress (quiz only) -->
        <div v-if="currentView === 'quiz'" class="flex items-center gap-3 border-t border-[#F0F2F5] px-4 md:px-10 py-[6px]">
          <span class="text-[12px] font-medium text-[#999]">{{ currentQ.stageLabel }} · {{ stageQuestions.current }}/{{
            stageQuestions.total }}</span>
          <div class="h-[2px] flex-1 rounded-full bg-[#E4E6EA]">
            <div class="h-full rounded-full bg-[#1B3A5C]/60 transition-all duration-500"
              :style="{ width: (stageQuestions.current / stageQuestions.total * 100) + '%' }"></div>
          </div>
          <span class="text-[12px] text-[#999]">{{ Math.round(stageQuestions.current / stageQuestions.total * 100) }}%
            完成</span>
        </div>
      </header>

      <!-- ═══ Content ═══ -->
      <main class="flex-1 overflow-y-auto">
        <Transition name="view-fade" mode="out-in">

          <!-- ─── Quiz View ─── -->
          <div v-if="currentView === 'quiz'" key="quiz">
            <Transition :name="slideDir" mode="out-in">
              <div :key="currentQuestion" class="mx-auto w-full max-w-[900px] px-4 md:px-10 py-10">
                <!-- Stage badge + Tag -->
                <div class="mb-2 flex items-center gap-2">
                  <span class="rounded-full bg-[#EEF2F7] px-3 py-1 text-[12px] font-semibold text-[#1B3A5C]">{{
                    currentQ.stageLabel }}</span>
                  <i class="fa-solid fa-circle text-[4px] text-[#CCC]"></i>
                  <span class="rounded-full bg-[#F5F5F5] px-3 py-1 text-[12px] font-medium text-[#888]">{{ currentQ.tag
                  }}</span>
                </div>

                <h2 class="mt-4 text-[26px] font-black leading-[36px] tracking-[-0.5px] text-[#111]">{{ currentQ.title
                }}</h2>
                <p class="mt-2 text-[14px] leading-[22px] text-[#888]">{{ currentQ.subtitle }}</p>

                <!-- Grid -->
                <div v-if="currentQ.type === 'grid'" class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <button v-for="opt in currentQ.options" :key="opt.value"
                    @click="selectAnswer(currentQuestion, opt.value)"
                    class="flex flex-col items-start gap-1 rounded-xl border-2 px-5 py-5 text-left transition-all duration-200"
                    :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#EEF2F7] shadow-sm scale-[1.02]' : 'border-[#E4E6EA] bg-white hover:border-[#CCC] hover:shadow-sm'">
                    <span class="text-[15px] font-bold text-[#111]">{{ opt.label }}</span>
                    <span class="text-[12px] text-[#999]">{{ opt.en }}</span>
                  </button>
                </div>

                <!-- Pill -->
                <div v-if="currentQ.type === 'pill'" class="mt-8 flex flex-wrap gap-3">
                  <button v-for="opt in currentQ.options" :key="opt.value"
                    @click="selectAnswer(currentQuestion, opt.value)"
                    class="rounded-full border-2 px-6 py-3 text-[14px] font-medium transition-all duration-200"
                    :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white shadow-sm scale-[1.03]' : 'border-[#E4E6EA] bg-white text-[#333] hover:border-[#CCC]'">
                    <span v-if="isSelected(currentQuestion, opt.value)">✓ </span>{{ opt.label }}
                  </button>
                </div>

                <!-- List -->
                <div v-if="currentQ.type === 'list'" class="mt-8 flex flex-col gap-3">
                  <button v-for="(opt, j) in currentQ.options" :key="opt.value"
                    @click="selectAnswer(currentQuestion, opt.value)"
                    class="flex items-center gap-4 rounded-xl border-2 px-5 py-5 text-left transition-all duration-200"
                    :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#EEF2F7] shadow-sm' : 'border-[#E4E6EA] bg-white hover:border-[#CCC] hover:shadow-sm'">
                    <span
                      class="flex size-[34px] shrink-0 items-center justify-center rounded-lg text-[14px] font-bold transition-all duration-200"
                      :class="isSelected(currentQuestion, opt.value) ? 'bg-[#1B3A5C] text-white' : 'bg-[#F5F5F5] text-[#999]'">
                      {{ String.fromCharCode(65 + j) }}
                    </span>
                    <div class="flex flex-col gap-[2px]">
                      <span class="text-[15px] font-semibold text-[#111]">{{ opt.label }}</span>
                      <span class="text-[13px] text-[#888]">{{ opt.desc }}</span>
                    </div>
                    <div
                      class="ml-auto flex size-[20px] shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200"
                      :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#1B3A5C]' : 'border-[#DDD]'">
                      <i v-if="isSelected(currentQuestion, opt.value)"
                        class="fa-solid fa-check text-[10px] text-white"></i>
                    </div>
                  </button>
                </div>

                <!-- Multi-select -->
                <div v-if="currentQ.type === 'multi'" class="mt-8">
                  <div class="mb-4 flex items-center justify-between rounded-xl bg-[#F5F5F5] px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span v-for="i in currentQ.maxSelect" :key="i"
                        class="size-2 rounded-full transition-all duration-300"
                        :class="i <= multiCount ? 'bg-[#1B3A5C] scale-110' : 'bg-[#DDD]'"></span>
                    </div>
                    <span class="text-[12px] font-medium"
                      :class="multiCount >= currentQ.maxSelect ? 'text-[#1B3A5C]' : 'text-[#999]'">
                      已選 {{ multiCount }} / {{ currentQ.maxSelect }}
                      <template v-if="multiCount >= currentQ.maxSelect"> ✓ 已達上限</template>
                    </span>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button v-for="opt in currentQ.options" :key="opt.value"
                      @click="selectAnswer(currentQuestion, opt.value)"
                      class="rounded-full border-2 px-5 py-[10px] text-[13px] font-medium transition-all duration-200"
                      :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white scale-[1.03]' : 'border-[#E4E6EA] bg-white text-[#444] hover:border-[#CCC]'"
                      :disabled="!isSelected(currentQuestion, opt.value) && multiCount >= currentQ.maxSelect">
                      <span v-if="isSelected(currentQuestion, opt.value)">✓ </span>{{ opt.label }}
                    </button>
                  </div>
                </div>

                <!-- Direction cards -->
                <div v-if="currentQ.type === 'direction'" class="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                  <button v-for="opt in currentQ.options" :key="opt.value"
                    @click="selectAnswer(currentQuestion, opt.value)"
                    class="flex flex-col items-start gap-2 rounded-xl border-2 px-5 pb-5 pt-6 text-left transition-all duration-200"
                    :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#EEF2F7] shadow-sm scale-[1.02]' : 'border-[#E4E6EA] bg-white hover:border-[#CCC] hover:shadow-sm'">
                    <span class="text-[28px] leading-none">{{ opt.icon }}</span>
                    <span class="mt-2 text-[15px] font-bold text-[#111]">{{ opt.label }}</span>
                    <span class="text-[12px] text-[#888]">{{ opt.desc }}</span>
                  </button>
                </div>

                <!-- Scale -->
                <div v-if="currentQ.type === 'scale'" class="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4">
                  <button v-for="opt in currentQ.options" :key="opt.value"
                    @click="selectAnswer(currentQuestion, opt.value)"
                    class="flex flex-col items-start gap-3 rounded-xl border-2 px-6 pt-6 pb-5 text-left transition-all duration-200"
                    :class="isSelected(currentQuestion, opt.value) ? 'border-[#1B3A5C] bg-[#EEF2F7] shadow-sm scale-[1.02]' : 'border-[#E4E6EA] bg-white hover:border-[#CCC] hover:shadow-sm'">
                    <div class="flex gap-1">
                      <span v-for="d in 4" :key="d" class="text-[14px] transition-colors duration-200"
                        :class="d <= opt.dots ? 'text-[#1B3A5C]' : 'text-[#DDD]'">◆</span>
                    </div>
                    <div>
                      <p class="text-[15px] font-bold text-[#111]">{{ opt.label }}</p>
                      <p class="text-[12px] text-[#999]">{{ opt.en }}</p>
                    </div>
                  </button>
                </div>
              </div>
            </Transition>
          </div>

          <!-- ─── Path Select View ─── -->
          <div v-else-if="currentView === 'pathSelect'" key="pathSelect"
            class="mx-auto w-full max-w-[900px] px-4 md:px-10 py-10">
            <!-- Centered hero -->
            <div class="flex flex-col items-center text-center anim-stagger-1">
              <!-- Concentric circles icon -->
              <div class="relative mb-6 flex size-[100px] items-center justify-center">
                <div
                  class="absolute inset-0 animate-[pulseRing_2s_ease-in-out_infinite] rounded-full border border-[#1B3A5C]/10">
                </div>
                <div class="absolute inset-3 rounded-full border border-[#1B3A5C]/18"></div>
                <div class="absolute inset-6 rounded-full border border-[#1B3A5C]/26"></div>
                <div class="flex size-[28px] items-center justify-center rounded-lg bg-[#1B3A5C]/90">
                  <div class="size-2 rounded-sm bg-white"></div>
                </div>
              </div>

              <span
                class="mb-4 inline-flex items-center rounded-full border border-[#E4E6EA] bg-[#EDF2F7] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[1px] text-[#1B3A5C]">
                分析完成
              </span>

              <h2 class="text-[26px] font-black md:text-[36px] tracking-[-1.5px] text-[#111]">{{ currentPath.personality.title }}</h2>
              <p class="mt-3 max-w-[480px] text-[15px] leading-[25px] text-[#555]">{{ currentPath.personality.subtitle
              }}</p>
            </div>

            <!-- 前三名方向 -->
            <div class="mt-10 grid gap-5 md:grid-cols-3">
              <button v-for="(path, i) in careerPaths" :key="i" @click="selectedPath = i"
                class="anim-stagger-card group relative flex flex-col rounded-2xl border-2 p-5 text-left transition-all duration-300"
                :class="selectedPath === i
                  ? 'border-[#1B3A5C] bg-[#EDF2F7] shadow-[0_8px_30px_rgba(27,58,92,0.12)]'
                  : 'border-[#E4E6EA] bg-white hover:border-[#CCC] hover:shadow-md'"
                :style="{ animationDelay: (0.2 + i * 0.15) + 's' }">
                <!-- Tag + selected -->
                <div class="flex items-center justify-between">
                  <span
                    class="rounded border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[1px] transition-colors duration-300"
                    :class="selectedPath === i
                      ? 'border-[#1B3A5C] bg-[#EDF2F7] text-[#1B3A5C]'
                      : 'border-[#E4E6EA] bg-[#F8F9FA] text-[#999]'">
                    {{ path.tag }}
                  </span>
                  <span v-if="selectedPath === i" class="text-[11px] font-bold text-[#1B3A5C]">✓ 選中</span>
                </div>

                <!-- Title -->
                <h3 class="mt-5 text-[20px] font-black transition-colors duration-300"
                  :class="selectedPath === i ? 'text-[#1B3A5C]' : 'text-[#111]'">{{ path.title }}</h3>
                <p class="mt-1 text-[12px] font-medium text-[#999]">{{ path.titleEn }}</p>

                <!-- Desc -->
                <p class="mt-4 text-[13px] font-medium leading-[21px] text-[#555]">{{ path.desc }}</p>

                <!-- Match bar -->
                <div class="mt-6 flex flex-col gap-1.5">
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-[#999]">適配度</span>
                    <span class="text-[20px] font-black transition-colors duration-300"
                      :class="selectedPath === i ? 'text-[#1B3A5C]' : 'text-[#111]'">{{ path.match }}%</span>
                  </div>
                  <div class="h-[5px] w-full rounded-full bg-[#E4E6EA]">
                    <div class="h-full rounded-full transition-all duration-1000 ease-out"
                      :class="selectedPath === i ? 'bg-[#1B3A5C]' : 'bg-[#AABBC8]'"
                      :style="{ width: barsAnimated ? path.match + '%' : '0%' }"></div>
                  </div>
                </div>
              </button>
            </div>

            <!-- CTA -->
            <div class="mt-10 flex justify-center anim-stagger-3">
              <button @click="showView('result')"
                class="flex items-center gap-2 rounded-xl bg-[#1B3A5C] px-8 py-4 text-[15px] font-bold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#14304d] hover:shadow-xl active:scale-95">
                探索此方向的課程 <i class="fa-solid fa-arrow-right text-[13px]"></i>
              </button>
            </div>
          </div>

          <!-- ─── Result View ─── -->
          <div v-else key="result" class="mx-auto w-full max-w-[900px] px-4 md:px-10 py-10">

            <!-- Personality hero -->
            <div class="rounded-2xl border border-[#E4E6EA] bg-white p-8 anim-stagger-1">
              <div class="flex items-start gap-6">
                <div
                  class="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1B3A5C] to-[#3672B5]">
                  <i :class="currentPath.icon" class="text-[24px] text-white"></i>
                </div>
                <div>
                  <span
                    class="inline-flex items-center rounded-full bg-[#EDF2F7] px-3 py-1 text-[11px] font-bold uppercase tracking-[1px] text-[#1B3A5C]">
                    {{ currentPath.tag }} · 適配度 {{ currentPath.match }}%
                  </span>
                  <h2 class="mt-2 text-[28px] font-black leading-[36px] tracking-[-0.5px] text-[#111]">{{
                    currentPath.personality.title }}</h2>
                  <p class="mt-1 text-[14px] text-[#888]">{{ currentPath.titleEn }}</p>
                </div>
              </div>

              <div class="mt-6 h-px bg-[#F0F2F5]"></div>

              <!-- Deep analysis -->
              <div class="mt-6">
                <h3 class="text-[15px] font-bold text-[#111]">
                  <i class="fa-solid fa-brain mr-2 text-[#3672B5]"></i>為什麼推薦這個方向
                </h3>
                <ul v-if="currentPath.reasons.length" class="mt-3 flex flex-wrap gap-2">
                  <li v-for="reason in currentPath.reasons" :key="reason"
                    class="rounded-full bg-[#EDF2F7] px-3 py-1 text-[12px] font-medium text-[#1B3A5C]">{{ reason }}</li>
                </ul>
                <p class="mt-3 text-[14px] leading-[24px] text-[#555]">{{ currentPath.personality.analysis }}</p>
              </div>

              <div class="mt-6 h-px bg-[#F0F2F5]"></div>

              <!-- Suggested direction -->
              <div class="mt-6">
                <h3 class="text-[15px] font-bold text-[#111]">
                  <i class="fa-solid fa-route mr-2 text-[#3672B5]"></i>建議發展方向
                </h3>
                <div class="mt-3 flex items-start gap-3 rounded-xl bg-[#F8F9FA] px-5 py-4">
                  <p class="text-[14px] font-medium leading-[24px] text-[#444]">{{ currentPath.personality.direction }}
                  </p>
                </div>
              </div>

              <div class="mt-6 h-px bg-[#F0F2F5]"></div>

              <!-- Skill scores -->
              <div class="mt-6">
                <h3 class="mb-4 text-[15px] font-bold text-[#111]">
                  <i class="fa-solid fa-chart-bar mr-2 text-[#3672B5]"></i>能力指標
                </h3>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div v-for="(score, i) in currentPath.scores" :key="score.label"
                    class="flex items-center gap-3 rounded-xl bg-[#F8F9FA] px-4 py-3">
                    <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F7]">
                      <i :class="score.icon" class="text-[14px] text-[#1B3A5C]"></i>
                    </div>
                    <div class="flex-1">
                      <div class="flex items-center justify-between">
                        <span class="text-[12px] font-medium text-[#666]">{{ score.label }}</span>
                        <span class="text-[14px] font-black text-[#1B3A5C]">{{ score.value }}</span>
                      </div>
                      <div class="mt-1.5 h-[4px] w-full rounded-full bg-[#E4E6EA]">
                        <div
                          class="h-full rounded-full bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-1000 ease-out"
                          :style="{ width: barsAnimated ? score.value + '%' : '0%', transitionDelay: (i * 150) + 'ms' }">
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Learning Path -->
            <div class="mt-8 anim-stagger-2">
              <div class="mb-4 flex items-center gap-2">
                <i class="fa-solid fa-map text-[16px] text-[#1B3A5C]"></i>
                <h3 class="text-[17px] font-extrabold tracking-[-0.3px] text-[#111]">學習路徑規劃</h3>
                <span class="ml-1 text-[12px] text-[#999]">· 每週 5 小時，預計 {{ currentPath.learningPath.reduce((sum, s) => sum + s.weeks, 0) }} 週完成</span>
              </div>
              <div class="relative rounded-2xl border border-[#E4E6EA] bg-white p-6">
                <!-- Vertical connector line -->
                <div
                  class="absolute bottom-[60px] left-[39px] top-[56px] w-px bg-gradient-to-b from-[#1B3A5C] via-[#1B3A5C]/40 to-[#E4E6EA]">
                </div>

                <div v-for="(lp, i) in currentPath.learningPath" :key="i" class="relative flex items-start gap-5 py-4">
                  <!-- Step circle -->
                  <div
                    class="relative z-10 flex size-[34px] shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300"
                    :class="i === 0 ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#E4E6EA] bg-white text-[#1B3A5C]'">
                    <i :class="lp.icon" class="text-[13px]"></i>
                  </div>
                  <!-- Content -->
                  <div class="flex-1 pb-2">
                    <div class="flex items-center gap-3">
                      <span class="text-[10px] font-bold uppercase tracking-[1px] text-[#999]">STEP {{ lp.step }}</span>
                      <span class="rounded-full bg-[#EDF2F7] px-2.5 py-0.5 text-[10px] font-semibold text-[#1B3A5C]">約 {{ lp.weeks }} 週 · {{ lp.hours }} 小時</span>
                    </div>
                    <h4 class="mt-1 text-[15px] font-bold text-[#111]">{{ lp.title }}</h4>
                    <p class="mt-1 text-[13px] leading-[20px] text-[#888]">{{ lp.desc }}</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Course Bundle -->
            <div class="mt-8 anim-stagger-3">
              <div class="mb-4 flex items-center gap-3">
                <i class="fa-solid fa-graduation-cap text-[16px] text-[#1B3A5C]"></i>
                <h3 class="text-[17px] font-extrabold tracking-[-0.3px] text-[#111]">推薦課程組合包</h3>
                <span class="rounded-full bg-[#FF6B35] px-3 py-1 text-[11px] font-bold text-white">省 {{
                  currentPath.bundle.discountPercent }}%</span>
              </div>

              <div class="overflow-hidden rounded-2xl border border-[#E4E6EA] bg-white">
                <!-- Bundle header -->
                <div class="border-b border-[#F0F2F5] bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] px-6 py-4">
                  <h4 class="text-[16px] font-bold text-white">{{ currentPath.bundle.name }}</h4>
                  <p class="mt-0.5 text-[12px] text-white/70">{{ currentPath.bundle.subtitle }}</p>
                </div>

                <!-- Courses -->
                <div class="divide-y divide-[#F0F2F5]">
                  <div v-for="course in currentPath.bundle.courses" :key="course.id"
                    class="flex items-center gap-4 px-6 py-4 transition-colors duration-150 hover:bg-[#FAFBFC]">
                    <div class="size-[60px] shrink-0 overflow-hidden rounded-lg bg-[#F0F2F5]">
                      <img :src="course.image" :alt="course.title" class="size-full object-cover" />
                    </div>
                    <div class="min-w-0 flex-1">
                      <h5 class="truncate text-[14px] font-bold text-[#111]">{{ course.title }}</h5>
                      <p class="mt-0.5 truncate text-[12px] text-[#888]">{{ course.desc }}</p>
                    </div>
                    <div class="shrink-0 text-right">
                      <p class="text-[12px] text-[#BBB] line-through">NT${{ course.price.toLocaleString() }}</p>
                      <p class="text-[14px] font-bold text-[#1B3A5C]">{{ isOwned(course.id) ? '已擁有' : 'NT$' + course.discounted.toLocaleString() }}</p>
                    </div>
                  </div>
                </div>

                <!-- Pricing & CTA -->
                <div class="border-t border-[#E4E6EA] bg-[#F8F9FA] px-6 py-5">
                  <div class="flex items-center justify-between">
                    <div>
                      <div class="flex items-center gap-3">
                        <span class="text-[14px] text-[#999] line-through">NT${{
                          bundleOriginal.toLocaleString() }}</span>
                        <span
                          class="rounded-full bg-[#FF6B35]/10 px-2.5 py-0.5 text-[12px] font-bold text-[#FF6B35]">-{{
                            currentPath.bundle.discountPercent }}%</span>
                      </div>
                      <p class="mt-1 text-[24px] font-black text-[#1B3A5C]">NT${{
                        bundlePrice.toLocaleString() }}</p>
                    </div>
                    <button @click="addBundleToCart" :disabled="allBundleInCart"
                      class="flex items-center gap-2 rounded-xl px-6 py-3 text-[14px] font-bold transition-all duration-300"
                      :class="allBundleInCart
                        ? 'bg-[#10B981] text-white cursor-default'
                        : 'bg-[#1B3A5C] text-white hover:-translate-y-0.5 hover:bg-[#14304d] hover:shadow-lg active:scale-95'">
                      <template v-if="allBundleInCart">
                        <i class="fa-solid fa-check"></i> {{ bundleToBuy.length ? '已加入購物車' : '已擁有全部課程' }}
                      </template>
                      <template v-else>
                        <i class="fa-solid fa-cart-plus"></i> 整組加入購物車
                      </template>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="mt-8 flex flex-wrap items-center justify-center gap-4 pb-4 anim-stagger-4">
              <button @click="goTo({ name: 'search', query: { domain: currentPath.domain } })"
                class="flex items-center gap-2 rounded-xl bg-[#3672B5] px-6 py-3 text-[14px] font-semibold text-white transition-all duration-200 hover:bg-[#2d5f97]">
                查看完整學習路徑 <i class="fa-solid fa-road text-[12px]"></i>
              </button>
              <button @click="showView('pathSelect')"
                class="flex items-center gap-2 rounded-xl border border-[#E4E6EA] px-6 py-3 text-[14px] font-medium text-[#555] transition-all duration-200 hover:bg-white hover:shadow-sm">
                <i class="fa-solid fa-chevron-left text-[12px]"></i> 返回方向選擇
              </button>
              <button @click="restart"
                class="flex items-center gap-2 rounded-xl border border-[#E4E6EA] px-6 py-3 text-[14px] font-medium text-[#555] transition-all duration-200 hover:bg-white hover:shadow-sm">
                <i class="fa-solid fa-arrow-rotate-left text-[12px]"></i> 重新測驗
              </button>
              <button @click="leave"
                class="flex items-center gap-2 rounded-xl bg-[#1B3A5C] px-6 py-3 text-[14px] font-semibold text-white transition-all duration-200 hover:bg-[#14304d] hover:shadow-md">
                回到首頁 <i class="fa-solid fa-chevron-right text-[12px]"></i>
              </button>
            </div>
          </div>

        </Transition>
      </main>

      <!-- ═══ Footer ═══ -->
      <footer v-if="currentView === 'quiz'" class="shrink-0 border-t border-[#E4E6EA] bg-white">
        <div class="mx-auto flex w-full max-w-[900px] items-center justify-between px-4 md:px-10 py-4">
          <button v-if="currentQuestion > 0" @click="prev"
            class="flex items-center gap-2 rounded-xl border border-[#E4E6EA] px-5 py-[10px] text-[14px] font-medium text-[#666] transition-all duration-200 hover:bg-[#F8F9FA] hover:shadow-sm">
            <i class="fa-solid fa-chevron-left text-[12px]"></i> 上一題
          </button>
          <button v-else @click="leave"
            class="flex items-center gap-2 rounded-xl border border-[#E4E6EA] px-5 py-[10px] text-[14px] font-medium text-[#666] transition-all duration-200 hover:bg-[#F8F9FA] hover:shadow-sm">
            <i class="fa-solid fa-house text-[12px]"></i> 回首頁
          </button>

          <button @click="next" :disabled="!canProceed"
            class="flex items-center gap-2 rounded-xl px-6 py-[10px] text-[14px] font-semibold transition-all duration-200"
            :class="canProceed ? 'bg-[#1B3A5C] text-white hover:bg-[#14304d] hover:shadow-md active:scale-95' : 'cursor-not-allowed bg-[#E4E6EA] text-[#BBB]'">
            <template v-if="currentQuestion < totalQuestions - 1">下一題 <i
                class="fa-solid fa-chevron-right text-[12px]"></i></template>
            <template v-else><i class="fa-solid fa-sparkles text-[12px]"></i> 分析結果</template>
          </button>
        </div>
      </footer>

      <footer v-else-if="currentView === 'pathSelect'" class="shrink-0 border-t border-[#E4E6EA] bg-white">
        <div class="mx-auto flex w-full max-w-[900px] items-center px-4 md:px-10 py-4">
          <button @click="backToQuiz"
            class="flex items-center gap-2 rounded-xl border border-[#E4E6EA] px-5 py-[10px] text-[14px] font-medium text-[#555] transition-all duration-200 hover:bg-[#F8F9FA] hover:shadow-sm">
            <i class="fa-solid fa-chevron-left text-[12px]"></i> 返回測驗
          </button>
          <button @click="restart"
            class="ml-auto flex items-center gap-2 rounded-xl border border-[#E4E6EA] px-5 py-[10px] text-[14px] font-medium text-[#555] transition-all duration-200 hover:bg-[#F8F9FA]">
            <i class="fa-solid fa-arrow-rotate-left text-[12px]"></i> 重新測驗
          </button>
        </div>
      </footer>

    </div>

  </Teleport>
</template>

<style scoped>
/* View transitions */
.view-fade-enter-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.view-fade-leave-active {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.view-fade-enter-from {
  opacity: 0;
  transform: translateY(24px);
}

.view-fade-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}

/* Question slide */
.slide-next-enter-active,
.slide-next-leave-active,
.slide-prev-enter-active,
.slide-prev-leave-active {
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-next-enter-from {
  opacity: 0;
  transform: translateX(60px);
}

.slide-next-leave-to {
  opacity: 0;
  transform: translateX(-60px);
}

.slide-prev-enter-from {
  opacity: 0;
  transform: translateX(-60px);
}

.slide-prev-leave-to {
  opacity: 0;
  transform: translateX(60px);
}

/* Staggered animations */
@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulseRing {

  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }

  50% {
    transform: scale(1.06);
    opacity: 0.7;
  }
}

.anim-stagger-1 {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s both;
}

.anim-stagger-2 {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.25s both;
}

.anim-stagger-3 {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.4s both;
}

.anim-stagger-4 {
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.55s both;
}

.anim-stagger-card {
  animation: fadeSlideUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) both;
}
</style>
