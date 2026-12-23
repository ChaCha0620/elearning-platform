<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import CatMark from '../common/CatMark.vue'
import LineBadge from '../common/LineBadge.vue'
import RouteLine from '../common/RouteLine.vue'
import StepLine from '../common/StepLine.vue'
import { useCart } from '../../composables/useCart'
import { useDialog } from '../../composables/useDialog.js'
import { useToast } from '../../composables/useToast.js'
import { getDomain } from '../../data/learningPaths.js'
import { useProfileStore } from '../../stores/profile.js'
import { isQuizComplete, quizQuestions as questions, rankCareers } from '../../utils/careerQuiz.js'
import { money } from '../../utils/format.js'
import { planRoute } from '../../utils/routePlan.js'

const router = useRouter()
const emit = defineEmits(['close'])
const { addToCart, isInCart, isOwned } = useCart()
const { toast } = useToast()
const profile = useProfileStore()

const total = questions.length

/* 作答隨時存檔：中途離開可以接著答，做完的結果也能回來看 */
const answers = ref({ ...profile.quiz?.answers })
const finished = isQuizComplete(answers.value)
const firstEmpty = questions.findIndex((_, i) => !answers.value[i]?.length)
const view = ref(finished ? 'result' : 'quiz')
const index = ref(finished ? total - 1 : Math.max(0, firstEmpty))
const question = computed(() => questions[index.value])
const isMulti = computed(() => question.value.type === 'multi')

function save(done = false) {
  profile.quiz = { answers: { ...answers.value }, done, at: new Date().toISOString() }
}

let advanceTimer = null
function select(value) {
  clearTimeout(advanceTimer)
  const i = index.value
  if (isMulti.value) {
    const current = answers.value[i] || []
    if (current.includes(value)) answers.value[i] = current.filter((v) => v !== value)
    else if (current.length < question.value.maxSelect) answers.value[i] = [...current, value]
  } else {
    answers.value[i] = value
    /* 單選題選完就往下，不必每題多按一次；最後一題留給使用者自己送出 */
    if (i < total - 1) advanceTimer = setTimeout(next, 260)
  }
  save()
}

const isSelected = (value) => [answers.value[index.value]].flat().includes(value)
const chosen = computed(() => (isMulti.value ? answers.value[index.value]?.length || 0 : 0))
const canProceed = computed(() => Boolean(answers.value[index.value]?.length))

function next() {
  clearTimeout(advanceTimer)
  if (!canProceed.value) return
  if (index.value < total - 1) index.value++
  else {
    save(true)
    picked.value = 0
    view.value = 'result'
  }
}

function prev() {
  clearTimeout(advanceTimer)
  if (index.value > 0) index.value--
}

function restart() {
  answers.value = {}
  profile.quiz = null
  index.value = 0
  view.value = 'quiz'
}

function leave() {
  if (view.value === 'quiz' && Object.keys(answers.value).length) toast('作答進度已保留，下次可以接著答')
  emit('close')
}

/* ── 結果：適合程度最高的三個方向，一次看一個 ── */
const picked = ref(0)
const results = computed(() => rankCareers(answers.value).slice(0, 3).map((r) => ({ ...r, line: getDomain(r.domain) })))
const result = computed(() => results.value[picked.value])
const route = computed(() => planRoute({ career: result.value.key }))
/* 組合包裡的課有折扣，路線上多補的先修課照原價；已擁有的不計 */
const toBuy = computed(() => {
  const discounted = new Map(result.value.bundle.courses.map((c) => [c.id, c.discounted]))
  return route.value.stops.map((s) => s.course).filter((c) => !isOwned(c.id))
    .map((c) => ({ id: c.id, original: c.priceValue, price: discounted.get(c.id) ?? c.priceValue }))
})
const sum = (key) => toBuy.value.reduce((s, c) => s + c[key], 0)
const allInCart = computed(() => toBuy.value.every((c) => isInCart(c.id)))

function addAll() {
  toBuy.value.forEach((c) => addToCart(c.id, { price: c.price }))
  toast(`已加入 ${toBuy.value.length} 門課`, { action: '去結帳', onAction: () => router.push({ name: 'checkout' }) })
}

const root = ref(null)
const scroller = ref(null)
useDialog(root, leave)
/* 換題、換畫面都從最上面開始看 */
const toTop = () => { if (scroller.value) scroller.value.scrollTop = 0 }
onBeforeUnmount(() => clearTimeout(advanceTimer))
</script>

<template>
  <Teleport to="body">
    <div ref="root" role="dialog" aria-modal="true" aria-label="方向測驗" class="fixed inset-0 z-[100] flex flex-col bg-white">
      <header class="shrink-0 border-b border-line">
        <div class="wrap flex h-16 items-center gap-4">
          <p class="flex items-center gap-2 font-title text-lead font-bold"><CatMark class="h-8 w-auto" />方向測驗</p>
          <p v-if="view === 'quiz'" class="ml-auto text-ink-2">{{ index + 1 }} / {{ total }}</p>
          <button type="button" aria-label="關閉測驗" class="icon-btn -mr-3" :class="view !== 'quiz' && 'ml-auto'" @click="leave"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </header>

      <main ref="scroller" class="flex-1 overflow-y-auto">
        <Transition name="page" mode="out-in" @before-enter="toTop">
          <!-- 作答 -->
          <div v-if="view === 'quiz'" :key="index" class="mx-auto w-full max-w-[760px] px-5 pb-10 pt-8 md:pt-14">
            <StepLine :total="total" :current="index" />
            <h2 class="mt-10 text-h2 md:text-h1">{{ question.title }}</h2>
            <p class="mt-2 text-ink-2">{{ question.subtitle }}<b v-if="isMulti" class="ml-2 text-ink" role="status">已選 {{ chosen }} / {{ question.maxSelect }}</b></p>
            <div class="mt-8 grid gap-3" :class="question.options.some((o) => o.desc) ? 'sm:grid-cols-2' : 'grid-cols-2'">
              <button v-for="o in question.options" :key="o.value" type="button" class="choice" :aria-pressed="isSelected(o.value)"
                :disabled="isMulti && !isSelected(o.value) && chosen >= question.maxSelect" @click="select(o.value)">
                <span><span class="block text-[16px] font-bold">{{ o.label }}</span><span v-if="o.desc" class="mt-0.5 block text-note text-ink-2">{{ o.desc }}</span></span>
              </button>
            </div>
          </div>

          <!-- 結果 -->
          <div v-else key="result" class="wrap pb-20 pt-8 md:pt-14" :style="{ '--line': result.line.color }">
            <div class="flex flex-wrap gap-2" role="group" aria-label="適合的方向">
              <button v-for="(r, i) in results" :key="r.key" type="button" class="chip !min-h-12 !rounded-3xl !pl-2" :aria-pressed="picked === i" @click="picked = i">
                <LineBadge :line="r.line" />{{ r.title }}<b class="tabular-nums">{{ r.match }}%</b>
              </button>
            </div>

            <div class="mt-10 grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_400px]">
              <div>
                <p class="text-ink-2">{{ picked === 0 ? '最適合你的方向' : '也適合你的方向' }}</p>
                <h2 class="mt-1 display">{{ result.personality.title }}</h2>
                <p class="mt-3 max-w-[34em] text-lead text-ink-2">{{ result.desc }}</p>
              </div>
              <div>
                <h3 class="text-lead">{{ result.reasons.length ? '為什麼' : '關聯較少' }}</h3>
                <ul v-if="result.reasons.length" class="mt-2 divide-y divide-line">
                  <li v-for="reason in result.reasons" :key="reason" class="py-2.5">{{ reason }}</li>
                </ul>
                <p v-else class="mt-2 text-ink-2">{{ result.personality.analysis }}</p>
              </div>
            </div>

            <h3 class="mt-14 text-h2">從「{{ route.stops[0].course.title }}」開始</h3>
            <p class="mt-1 text-ink-2">{{ route.stops.length }} 門課，{{ route.hours }} 小時。每週學 5 小時，約 {{ route.weeks }} 週走完。</p>
            <RouteLine :key="result.key" class="mt-8" :stops="route.stops" :color="result.line.color" :terminal="result.title" />

            <div class="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-line pt-6">
              <template v-if="toBuy.length">
                <p><b class="font-title text-h1">{{ money(sum('price')) }}</b><s v-if="sum('original') > sum('price')" class="ml-3 text-ink-3">{{ money(sum('original')) }}</s></p>
                <router-link v-if="allInCart" :to="{ name: 'checkout' }" class="btn btn-lg">已加入，前往結帳</router-link>
                <button v-else type="button" class="btn btn-lg" @click="addAll">{{ toBuy.length < route.stops.length ? `把其餘 ${toBuy.length} 門加入購物車` : `${toBuy.length} 門一起加入購物車` }}</button>
              </template>
              <p v-else class="font-bold text-ok">這條路線的課你都擁有了</p>
              <router-link :to="{ name: 'search', query: { domain: result.domain } }" class="link">看{{ result.line.label }}的全部課程</router-link>
              <button type="button" class="link lg:ml-auto" @click="restart">重新測驗</button>
            </div>
          </div>
        </Transition>
      </main>

      <footer v-if="view === 'quiz'" class="shrink-0 border-t border-line">
        <div class="mx-auto flex w-full max-w-[760px] items-center justify-between px-5 py-3">
          <button type="button" class="btn btn-ghost" :class="index === 0 && 'invisible'" @click="prev">上一題</button>
          <button type="button" class="btn" :disabled="!canProceed" @click="next">{{ index < total - 1 ? '下一題' : '看結果' }}</button>
        </div>
      </footer>
    </div>
  </Teleport>
</template>
