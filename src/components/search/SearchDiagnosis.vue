<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PrefsBar from './PrefsBar.vue'
import { useDialog } from '../../composables/useDialog.js'
import { useFit } from '../../composables/useFit.js'
import { useProfileStore } from '../../stores/profile.js'
import { getQuiz, isAnswered } from '../../utils/diagnosis.js'

const props = defineProps({
  keyword: { type: String, default: '' },
  /* 診斷的範圍；題目的選項由這些課程產生 */
  courses: { type: Array, default: () => [] },
  autoStart: { type: Boolean, default: false }
})
const emit = defineEmits(['open', 'close', 'done'])
const profile = useProfileStore()
const { hasPrefs, rank } = useFit()

const phase = ref('idle') // idle → quiz → loading → result
const quiz = ref(null)
const answers = ref({})
const currentStep = ref(0)
const result = ref(null)
const showReview = ref(false)
const dialog = ref(null)
useDialog(dialog, () => phase.value === 'quiz' && reset())

const steps = computed(() => quiz.value?.steps(answers.value) || [])
const step = computed(() => steps.value[currentStep.value])
const canGoNext = computed(() => Boolean(step.value) && isAnswered(step.value, answers.value))
const isLast = computed(() => currentStep.value === steps.value.length - 1)

function startQuiz() {
  quiz.value = getQuiz(props.keyword, props.courses)
  currentStep.value = 0
  answers.value = {}
  showReview.value = false
  phase.value = 'quiz'
  emit('open')
}
defineExpose({ startQuiz })

function select(option) {
  const { id, multiple, resets = [] } = step.value
  if (multiple) {
    const chosen = answers.value[id] || []
    answers.value[id] = chosen.includes(option.value) ? chosen.filter((v) => v !== option.value) : [...chosen, option.value]
    return
  }
  /* 換了領域，先前選的技能選項就不再適用 */
  if (answers.value[id] !== option.value) resets.forEach((key) => delete answers.value[key])
  answers.value[id] = option.value
}

function isSelected(option) {
  const value = answers.value[step.value.id]
  return step.value.multiple ? Boolean(value?.includes(option.value)) : value === option.value
}

/* ── 分析動畫 ── */
const loadingSteps = ['正在分析你的答案…', '比對課程的程度與技能…', '計算各課程的適配度…', '整理推薦結果…']
const loadingIndex = ref(0)
let timer = null

function nextStep() {
  if (!isLast.value) {
    currentStep.value++
    return
  }
  phase.value = 'loading'
  loadingIndex.value = 0
  timer = setInterval(() => {
    loadingIndex.value++
    if (loadingIndex.value < loadingSteps.length) return
    clearInterval(timer)
    finish()
  }, 450)
}

function finish() {
  const { prefs, known, selfSkills, result: detail } = quiz.value.diagnose(answers.value)
  profile.applyDiagnosis({ prefs, known, selfSkills })
  result.value = { type: quiz.value.type, ...detail }
  phase.value = 'result'
  emit('done')
}

function reset() {
  clearInterval(timer)
  if (phase.value === 'quiz' || phase.value === 'loading') emit('close')
  phase.value = 'idle'
  result.value = null
}

/* 換了關鍵字就收起結果；條件已經存起來，新的搜尋結果會照同一組條件排序 */
watch(() => props.keyword, reset)
watch(hasPrefs, (on) => { if (!on) reset() })
onMounted(() => { if (props.autoStart && !hasPrefs.value) startQuiz() })
onBeforeUnmount(() => clearInterval(timer))

const top = computed(() => (phase.value === 'result' ? rank(props.courses).items[0] : null))
</script>

<template>
  <div>
    <!-- 邀請 -->
    <button v-if="!hasPrefs" type="button" @click="startQuiz"
      class="relative block w-full overflow-hidden rounded-2xl border border-dashed border-[#C5CAD3] bg-gradient-to-r from-[#EEF2F7] to-[#F8F9FA] px-5 py-5 text-left transition-all duration-200 hover:border-[#1B3A5C]/40 hover:shadow-md md:px-7 md:py-6">
      <span class="pointer-events-none absolute -right-6 -top-6 size-28 rounded-full bg-[#1B3A5C]/5"></span>
      <span class="relative flex flex-wrap items-center justify-between gap-4">
        <span class="flex items-center gap-4">
          <span class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#1B3A5C]/10 text-xl">🧭</span>
          <span>
            <span class="block text-[15px] font-bold text-[#111]">不確定哪門課最適合自己？</span>
            <span class="mt-0.5 block text-[13px] text-[#666]">回答幾個問題，從這 {{ courses.length }} 門課中找出最適合的</span>
          </span>
        </span>
        <span class="shrink-0 rounded-lg bg-[#1B3A5C] px-5 py-2.5 text-[13px] font-semibold text-white">開始診斷</span>
      </span>
    </button>

    <!-- 已經有條件：直接顯示並提供修改 -->
    <PrefsBar v-else-if="phase !== 'result'">
      <button type="button" class="min-h-10 rounded-lg border border-[#C9D6E4] bg-white px-4 text-[13px] font-semibold text-[#1B3A5C] transition-colors hover:bg-[#F8F9FA]" @click="startQuiz">重新診斷</button>
    </PrefsBar>

    <!-- 結果 -->
    <section v-else aria-label="診斷結果" class="overflow-hidden rounded-2xl border border-[#D4EFDF] bg-gradient-to-r from-[#EAFAF1] to-[#F0FDF4]">
      <div class="flex flex-wrap items-start justify-between gap-3 px-5 py-5 md:px-7 md:py-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1A5C3A]/10 text-xl">🎉</div>
          <div>
            <p role="status" class="text-[16px] font-bold text-[#1A5C3A]">診斷完成！</p>
            <p v-if="result.type === 'css'" class="mt-0.5 text-[13px] text-[#555]">
              你答對了 <span class="font-bold text-[#1B3A5C]">{{ result.correct }}</span> / {{ result.total }} 題，CSS 程度為：<span class="font-bold text-[#1B3A5C]">{{ result.levelLabel }}</span>
            </p>
            <p v-else class="mt-0.5 text-[13px] text-[#555]">課程已依適配度排序，之後搜尋其他關鍵字也會照這組條件比對</p>
          </div>
        </div>
        <button type="button" @click="startQuiz" class="min-h-9 shrink-0 rounded-lg border border-[#B9DFC9] bg-white px-4 text-[12px] font-medium text-[#1A5C3A] transition-colors hover:bg-[#EAFAF1]">重新測驗</button>
      </div>

      <div v-if="result.type === 'css'" class="border-t border-[#D4EFDF]/60 px-5 pb-5 md:px-7">
        <button type="button" @click="showReview = !showReview" :aria-expanded="showReview" class="mt-3 flex min-h-8 items-center gap-1.5 text-[12px] font-medium text-[#1A5C3A] transition-colors hover:text-[#155D33]">
          <i class="fa-solid fa-chevron-down text-[11px] transition-transform duration-200" :class="showReview ? 'rotate-180' : ''"></i>
          {{ showReview ? '收起答題詳情' : '查看答題詳情' }}
        </button>
        <div v-if="showReview" class="mt-3 space-y-3">
          <div v-for="(d, i) in result.details" :key="i" class="flex items-start gap-2 rounded-xl border px-4 py-3" :class="d.isCorrect ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#FECACA] bg-[#FEF2F2]'">
            <span class="mt-0.5 text-[13px]">{{ d.isCorrect ? '✅' : '❌' }}</span>
            <div class="flex-1">
              <p class="text-[13px] font-medium text-[#333]">{{ i + 1 }}. {{ d.question }}</p>
              <p v-if="!d.isCorrect" class="mt-1 text-[12px] text-[#555]">正確答案：<span class="font-bold text-[#1A5C3A]">{{ d.correctAnswer.toUpperCase() }}</span></p>
              <p class="mt-1 text-[12px] text-[#555]">💡 {{ d.explanation }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="border-t border-[#D4EFDF]/60 bg-white/60 px-5 py-4 text-[13px] text-[#333] md:px-7">
        <p v-if="top?.fit && top.fit.percent >= 60">
          <router-link :to="{ name: 'courseDetail', params: { id: top.course.id } }" class="font-bold text-[#1A5C3A] hover:underline">🏆 最推薦：{{ top.course.title }}</router-link>
          <span class="text-[#555]">（適配度 {{ top.fit.percent }}%，{{ top.fit.criteria.filter((c) => c.ok).slice(0, 2).map((c) => c.text).join('、') }}）</span>
          <span v-if="top.fit.missing.length" class="mt-1.5 block text-[#7A5008]">! 開始前建議先學<template v-for="m in top.fit.missing" :key="m.id">「<router-link :to="{ name: 'courseDetail', params: { id: m.id } }" class="font-semibold underline underline-offset-2">{{ m.title }}</router-link>」</template></span>
        </p>
        <p v-else-if="top?.fit">
          這裡的課都和你的條件有些距離。
          <router-link v-if="keyword" :to="{ name: 'search', query: { by: 'match' } }" class="font-bold text-[#1A5C3A] underline underline-offset-2">看全站最適合你的課</router-link>
        </p>
        <p v-else>這些課程你都已經擁有或已經會了，換個關鍵字找新課程吧</p>
      </div>
    </section>

    <!-- 測驗視窗 -->
    <Teleport to="body">
      <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
        <div v-if="phase === 'quiz' || phase === 'loading'" class="fixed inset-0 z-[62] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" @mousedown.self="phase === 'quiz' && reset()">
          <div ref="dialog" role="dialog" aria-modal="true" :aria-label="quiz.title" class="relative flex max-h-[90vh] w-full max-w-[580px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl outline-none">

            <div v-if="phase === 'loading'" class="flex flex-col items-center justify-center px-10 py-16">
              <div class="mb-8 flex size-20 animate-pulse items-center justify-center rounded-full bg-[#EEF2F7] text-3xl">🔍</div>
              <div class="mb-4 h-2 w-full max-w-[300px] overflow-hidden rounded-full bg-[#E5E7EB]">
                <div class="h-full rounded-full bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-500 ease-out" :style="{ width: (loadingIndex + 1) / loadingSteps.length * 100 + '%' }"></div>
              </div>
              <p role="status" class="text-[14px] font-medium text-[#555]">{{ loadingSteps[loadingIndex] }}</p>
            </div>

            <template v-else-if="step">
              <div class="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4 md:px-7 md:py-5">
                <div>
                  <h2 class="text-[17px] font-bold text-[#111]">{{ quiz.title }}</h2>
                  <p class="mt-0.5 text-[12px] text-[#666]">步驟 {{ currentStep + 1 }} / {{ steps.length }}</p>
                </div>
                <button type="button" aria-label="關閉" @click="reset" class="flex size-9 items-center justify-center rounded-full text-[#6E6E6E] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]">
                  <i class="fa-solid fa-xmark text-[18px]"></i>
                </button>
              </div>

              <div class="h-1 shrink-0 bg-[#E5E7EB]">
                <div class="h-full rounded-r bg-gradient-to-r from-[#1B3A5C] to-[#3672B5] transition-all duration-500" :style="{ width: ((currentStep + 1) / steps.length * 100) + '%' }"></div>
              </div>

              <div :key="step.id" class="flex-1 overflow-y-auto px-5 py-6 md:px-7">
                <h3 class="text-[15px] font-bold leading-relaxed text-[#111]">{{ step.title }}</h3>
                <p v-if="step.subtitle" class="mt-1 text-[13px] text-[#666]">{{ step.subtitle }}</p>
                <div class="mt-5 flex flex-col gap-2">
                  <button v-for="o in step.options" :key="o.value" type="button" :aria-pressed="isSelected(o)" @click="select(o)"
                    class="flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[14px] font-medium transition-all duration-150 md:px-5 md:py-4"
                    :class="isSelected(o) ? 'border-[#1B3A5C] bg-[#EEF2F7] text-[#1B3A5C] shadow-sm' : 'border-[#E4E6EA] bg-white text-[#333] hover:border-[#C5CAD3] hover:bg-[#FAFBFC]'">
                    <span v-if="step.multiple || step.lettered" class="flex size-5 shrink-0 items-center justify-center border-2 text-[11px] font-bold transition-colors"
                      :class="[step.multiple ? 'rounded' : 'rounded-full', isSelected(o) ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#D1D5DB] text-[#666]']">
                      <template v-if="step.lettered">{{ o.value.toUpperCase() }}</template>
                      <i v-else-if="isSelected(o)" class="fa-solid fa-check text-[10px]"></i>
                    </span>
                    <span v-if="o.icon" class="text-lg">{{ o.icon }}</span>
                    {{ o.label }}
                  </button>
                </div>
              </div>

              <div class="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-4 md:px-7">
                <button type="button" :class="currentStep === 0 && 'invisible'" @click="currentStep--" class="min-h-10 rounded-lg border border-[#E4E6EA] px-4 text-[13px] font-medium text-[#555] transition-colors hover:bg-[#F3F4F6]">← 上一題</button>
                <button type="button" @click="nextStep" :disabled="!canGoNext" class="min-h-10 rounded-lg bg-[#1B3A5C] px-5 text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[#17314d] disabled:cursor-not-allowed disabled:opacity-40">{{ isLast ? '查看結果' : '下一題 →' }}</button>
              </div>
            </template>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
