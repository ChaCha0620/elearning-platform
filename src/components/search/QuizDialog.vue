<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import CatArt from '../common/CatArt.vue'
import DomainIcon from '../common/DomainIcon.vue'
import ModalCard from '../common/ModalCard.vue'
import { useToast } from '../../composables/useToast.js'
import { isAnswered, resumeQuiz } from '../../utils/diagnosis.js'
import { readDraft, saveDraft } from '../../utils/draft.js'

/**
 * 診斷與測驗共用的視窗：一次一題，答完播一小段分析，再把答案的結果（quiz.diagnose）交給外面。
 * 有 result 插槽時，結果接著顯示在同一個視窗裡；沒有就由外面關掉。
 */
const props = defineProps({ quiz: { type: Object, required: true } })
const emit = defineEmits(['close', 'finish'])

const { toast, dismissGroup } = useToast()
dismissGroup('quiz')

/* 答到一半離開，下次從那一題接著答 */
const draftKey = `quiz:${props.quiz.key}`
const saved = resumeQuiz(props.quiz, JSON.parse(readDraft(draftKey) || 'null'))
const resumed = ref(saved.index > 0)
const keep = () => saveDraft(draftKey, JSON.stringify({ answers: answers.value, at: index.value }))

const phase = ref('quiz') // quiz → loading → result
const answers = ref({ ...saved.answers })
/* 按過「下一題」的答案才會影響後面的題目，選擇的當下不會透露對錯 */
const confirmed = ref(saved.answers)
const index = ref(saved.index)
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
    total: main.length || tests,
    at: main.length ? no + (step.value?.isTest ? tested / (tests + 1) : 0) : tested
  }
})

/* 問喜好的單選題，點了就接著問下一題；考題與鍵盤操作由使用者自己按「下一題」 */
const AUTO_NEXT = 450
let nextTimer = null
function select(option, pointer) {
  clearTimeout(nextTimer)
  const { id, multiple, lettered, resets = [] } = step.value
  if (multiple) {
    const chosen = answers.value[id] || []
    answers.value[id] = chosen.includes(option.value) ? chosen.filter((v) => v !== option.value) : [...chosen, option.value]
    return
  }
  /* 換了領域，先前選的程度與技能就不再適用 */
  if (answers.value[id] !== option.value) resets.forEach((key) => delete answers.value[key])
  answers.value[id] = option.value
  if (pointer && !lettered && !isLast.value) nextTimer = setTimeout(next, AUTO_NEXT)
}

function isSelected(option) {
  const value = answers.value[step.value.id]
  return step.value.multiple ? Boolean(value?.includes(option.value)) : value === option.value
}

/* 換題後從標題開始，螢幕報讀器會念出新的題目；等前一題滑出去，新的標題才在畫面上 */
const heading = ref(null)
let moved = false
watch(heading, (el) => {
  if (!el || !moved) return
  el.closest('.overflow-y-auto').scrollTop = 0
  el.focus({ preventScroll: true })
})
function go(to) {
  clearTimeout(nextTimer)
  moved = true
  index.value = to
  keep()
}
function restart() {
  resumed.value = false
  answers.value = {}
  confirmed.value = {}
  go(0)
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
let timer = null

function analyse() {
  phase.value = 'loading'
  timer = setInterval(() => {
    loadingIndex.value++
    if (loadingIndex.value < loadingSteps.value.length) return
    clearInterval(timer)
    timer = setTimeout(() => {
      saveDraft(draftKey, '')
      emit('finish', props.quiz.diagnose(confirmed.value))
      phase.value = 'result'
      nextTick(() => card.value?.el.querySelector('[data-autofocus]')?.focus({ preventScroll: true }))
    }, 400)
  }, 450)
}
onBeforeUnmount(() => { clearInterval(timer); clearTimeout(timer); clearTimeout(nextTimer) })
/* 分析只有一兩秒：答題時就先把轉圈貓的連續圖抓好 */
new Image().src = `${import.meta.env.BASE_URL}art/k-oiia.webp`

function leave() {
  if (phase.value === 'loading') return
  const count = Object.keys(answers.value).length
  if (phase.value === 'quiz' && count) {
    keep()
    toast(`已經答的 ${count} 題幫你留著，下次可以接著答`, { group: 'quiz' })
  }
  emit('close')
}

const card = ref(null)
</script>

<template>
  <ModalCard ref="card" :label="quiz.title" fixed width="max-w-[620px]" :layer="105" :closable="phase !== 'loading'" @close="leave">
    <!-- 分析中：點一個一個連起來 -->
    <div v-if="phase === 'loading'" class="flex flex-col items-center px-8 pb-14 pt-8">
      <CatArt pose="oiia" class="w-[210px]" />
      <div class="mt-3 flex items-center" aria-hidden="true">
        <template v-for="(s, i) in loadingSteps" :key="s">
          <span v-if="i" class="h-2 w-10 overflow-hidden bg-track"><span class="block h-full bg-brand transition-[width] duration-400" :style="{ width: loadingIndex >= i ? '100%' : 0 }"></span></span>
          <span class="grid size-6 place-items-center rounded-full text-[13px] text-white transition-colors delay-200 duration-300" :class="loadingIndex > i ? 'bg-brand' : 'bg-track'"><AppIcon v-if="loadingIndex > i" name="check" /></span>
        </template>
      </div>
      <p role="status" class="mt-5 font-display text-[18px] text-ink">{{ loadingSteps[loadingIndex] || '分析完成！' }}</p>
    </div>

    <template v-else>
      <header class="shrink-0 px-5 pb-4 pr-16 pt-5 md:px-8 md:pt-6">
        <h2 class="flex items-center gap-2.5 text-[18px] leading-[1.4] text-ink"><AppIcon :name="quiz.icon" class="text-[26px] text-brand" />{{ quiz.title }}</h2>
        <template v-if="phase === 'quiz'">
          <!-- 一步是一個點；程度測驗的題目讓點與點之間的線慢慢接上 -->
          <div class="mt-3.5 flex h-6 items-center" aria-hidden="true">
            <template v-for="n in progress.total" :key="n">
              <span v-if="n > 1" class="h-1.5 flex-1 bg-track"><span class="block h-full bg-brand transition-[width] duration-500 ease-(--ease-out)" :style="{ width: Math.min(1, Math.max(0, progress.at - n + 1)) * 100 + '%' }"></span></span>
              <span class="relative grid shrink-0 place-items-center rounded-full transition-all duration-500 ease-(--ease-spring)" :class="n > progress.at ? 'size-3 bg-track' : n === Math.floor(progress.at) ? 'size-6 border-[6px] border-brand bg-white' : 'size-5 bg-brand text-[11px] text-white'"><AppIcon v-if="n < Math.floor(progress.at)" name="check" /></span>
            </template>
          </div>
          <p class="mt-2 text-[14px] text-mute">{{ progress.text }}<template v-if="resumed">・已接上次的答案 <button type="button" class="-my-2 ml-1 py-2 font-semibold text-brand-deep underline underline-offset-4" @click="restart">從頭開始</button></template></p>
        </template>
      </header>

      <slot v-if="phase === 'result'" name="result" />

      <template v-else-if="step">
        <div class="flex-1 overflow-y-auto border-t border-line bg-page px-5 py-6 md:px-8">
          <Transition name="step" mode="out-in">
            <div :key="step.id">
              <p v-if="step.no" class="mb-2.5 flex items-center gap-2.5 text-[14px] text-mute"><span class="rounded-full bg-brand px-3 py-1.5 font-display text-[13px] leading-none text-white">第 {{ step.no }} 題</span>{{ step.of }}</p>
              <h3 ref="heading" tabindex="-1" class="break-words text-[20px] leading-[1.5] text-ink outline-none!">{{ step.title }}</h3>
              <p v-if="step.subtitle" class="mt-1 text-[15px] leading-[1.6] text-body">{{ step.subtitle }}</p>
              <div class="mt-5 grid gap-2.5" :class="step.options.some((o) => o.domain) && 'grid-cols-2'">
                <button v-for="o in step.options" :key="o.value" type="button" :aria-pressed="isSelected(o)" class="group flex min-h-[56px] items-center gap-3.5 rounded-[18px] bg-white px-4 py-3 text-left text-[16px] leading-[1.55] text-ink ring-2 ring-inset transition-[box-shadow,background-color,scale] duration-200 active:scale-[0.985] md:px-5"
                  :class="[isSelected(o) ? 'bg-brand-soft! ring-brand' : 'ring-line hover:ring-line-strong', o.domain ? 'py-1.5! pl-2.5! max-sm:flex-col max-sm:gap-0 max-sm:px-2! max-sm:pb-2.5! max-sm:text-center' : step.id === 'domain' && 'col-span-2']" @click="select(o, $event.detail > 0)">
                  <DomainIcon v-if="o.domain" :domain="o.domain" class="-order-1 size-[60px] shrink-0 transition-transform duration-300 ease-(--ease-spring) group-hover:-rotate-6 group-hover:scale-110" />
                  <span class="grid size-7 shrink-0 place-items-center text-[14px] transition-colors" :class="[o.domain && 'order-last mr-1 max-sm:hidden', step.multiple ? 'rounded-[8px]' : 'rounded-full', isSelected(o) ? 'bg-brand text-white' : step.lettered ? 'bg-sunken text-body' : 'text-white ring-2 ring-inset ring-line-strong']">
                    <span v-if="step.lettered" class="font-display">{{ o.mark || o.value.toUpperCase() }}</span>
                    <AppIcon v-else-if="isSelected(o)" name="check" />
                  </span>
                  <AppIcon v-if="o.icon" :name="o.icon" class="text-[26px] text-brand" />
                  <span class="min-w-0 flex-1 break-words">{{ o.label }}</span>
                  <span v-if="o.dots" class="flex items-center" aria-hidden="true"><template v-for="n in 3" :key="n"><i v-if="n > 1" class="h-[3px] w-2.5" :class="n <= o.dots ? 'bg-brand' : 'bg-track'"></i><i class="size-2.5 rounded-full" :class="n <= o.dots ? 'bg-brand' : 'bg-track'"></i></template></span>
                </button>
              </div>
            </div>
          </Transition>
        </div>

        <footer class="flex shrink-0 items-center justify-between border-t border-line px-5 pb-3 pt-4 md:px-8">
          <button type="button" :class="index === 0 && 'invisible'" class="btn btn-ghost" @click="go(index - 1)"><AppIcon name="arrow-left" />上一題</button>
          <button type="button" :disabled="!canGoNext" class="btn btn-primary" @click="next">{{ isLast ? '查看結果' : '下一題' }}<AppIcon name="arrow-right" /></button>
        </footer>
      </template>
    </template>
  </ModalCard>
</template>

<style scoped>
.step-enter-active, .step-leave-active { transition: opacity 0.16s ease, transform 0.3s var(--ease-out); }
.step-enter-from { opacity: 0; transform: translateX(24px); }
.step-leave-to { opacity: 0; transform: translateX(-14px); }
</style>
