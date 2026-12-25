<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import StageTurntable from './StageTurntable.vue'
import { useOnboarding } from '../../composables/useOnboarding.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { hasPrefs } from '../../utils/fit.js'
import { scrollWay } from '../../utils/motion.js'

const emit = defineEmits(['open-quiz'])
const router = useRouter()
const { startTour } = useOnboarding()

/* 三個階段：color 是插圖與按鈕，edge 是按鈕的厚度，tint 是大圓 */
const stages = [
  {
    id: 'explore', label: '還沒有方向', icon: 'compass', color: '#7C3AED', edge: '#5320AC', tint: '#E4DAFE',
    title: '不確定自己適合什麼？先測再說。',
    text: '回答 8 題情境題，依你的背景、擅長能力與性向，找出最適合的方向，附上可以自由增減的課程組合。',
    features: ['8 題情境測驗', '六個方向一起比較', '專屬課程組合'],
    primary: { text: '開始斜槓潛力測驗', action: 'quiz' },
    secondary: { text: '先看六大領域', action: 'browse' }
  },
  {
    id: 'search', label: '已經有目標', icon: 'target', color: '#3672B5', edge: '#28598F', tint: '#CFE1F7',
    title: '知道想學什麼，幫你最快找到合適的課。',
    text: '用領域、程度和價格篩選，每門課都寫明講師、適合誰、要先會什麼，還有它和你的適配度。',
    features: ['6 大領域 × 3 級程度', '每門課都有適配度', '先修一次看懂'],
    primary: { text: '開始找課程', action: 'search-tour' },
    secondary: { text: '不確定程度？先做診斷', action: 'diagnose' }
  },
  {
    id: 'progress', label: '已經在學了', icon: 'chart-line-up', color: '#0D8361', edge: '#0A6148', tint: '#CDEFE1',
    title: '想知道學到哪了？看看你的技能雷達圖。',
    text: '每項能力現在幾分、離目標還差多少，都算給你看；接下來補哪一門最有用，也一起列好。',
    features: ['多維度技能雷達', '能力缺口分析', '學習進度追蹤'],
    primary: { text: '查看我的能力指標', action: 'skills' },
    secondary: { text: '回到我的課程', action: 'my-courses' }
  }
]

/* 停在符合使用者狀態的那一個：已經有課 → 在學、設過條件 → 有目標、其他 → 沒方向 */
const learning = useLearningStore()
const profile = useProfileStore()
const suggested = computed(() => (learning.enrolledIds.length ? 2 : hasPrefs(profile.prefs) ? 1 : 0))
const current = ref(suggested.value)
watch(suggested, (to) => { current.value = to })
const stage = computed(() => stages[current.value])

const quizText = computed(() =>
  profile.quiz?.done ? '查看測驗結果' : Object.keys(profile.quiz?.answers || {}).length ? '繼續上次的測驗' : stages[0].primary.text)
const primaryText = computed(() => (stage.value.primary.action === 'quiz' ? quizText.value : stage.value.primary.text))

const toSteps = () => document.getElementById('home-how-it-works').scrollIntoView({ behavior: scrollWay() })

const actions = {
  quiz: () => emit('open-quiz'),
  browse: () => router.push({ name: 'search' }),
  'search-tour': () => { startTour(); router.push({ name: 'search', query: { focus: '1' } }) },
  diagnose: () => router.push({ name: 'search', query: { by: 'match' } }),
  skills: () => router.push({ name: 'skillMetrics' }),
  'my-courses': () => router.push({ name: 'myCourses' })
}
</script>

<template>
  <section class="overflow-clip px-5 md:px-8 lg:px-12">
    <div class="mx-auto grid max-w-[1280px] items-center lg:min-h-[min(calc(100svh-168px),700px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:gap-8">
      <div class="contents lg:block">
        <div class="rise relative z-10 pt-6 max-lg:order-1 max-lg:text-center lg:pt-0">
          <p class="inline-flex items-center gap-2.5 font-display text-[16px] text-body lg:text-[18px]">
            <span class="size-2 rounded-full bg-brand"></span>資訊 × 設計 × 職涯
          </p>
          <h1 class="mt-3 text-[46px] font-black leading-[1.16] tracking-[-0.01em] sm:text-[60px] lg:mt-5 lg:text-[76px] low:text-[62px] short:mt-2.5 short:text-[54px]">
            <span class="block text-ink">找出你下一步</span>
            <span class="block text-brand">該學什麼。</span>
          </h1>
          <p class="mt-4 text-balance text-[16px] leading-[1.7] text-body lg:mt-6 lg:text-[18px] short:mt-3 short:text-[17px]">專為資訊與設計人才打造的進修與轉職導航平台。</p>
        </div>

        <div class="rise relative z-10 max-lg:order-3 lg:mt-9 short:mt-5" style="animation-delay: 0.12s">
          <p id="stage-label" class="mb-3 font-display text-[15px] text-body max-lg:hidden short:mb-2">你現在在哪個階段？</p>
          <div role="group" aria-labelledby="stage-label" class="relative grid grid-cols-3 rounded-[20px] bg-white p-1.5 shadow-md max-lg:-mt-2 lg:max-w-[540px]">
            <span aria-hidden="true" class="absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/3)] rounded-[15px] transition-[transform,background-color] duration-500 ease-(--ease-out)" :style="{ transform: `translateX(${current * 100}%)`, background: stage.color }"></span>
            <button v-for="(s, i) in stages" :key="s.id" type="button" :aria-pressed="i === current" class="relative flex min-h-[52px] items-center short:min-h-[46px] justify-center gap-2 rounded-[15px] font-display text-[15px] transition-colors duration-300 sm:text-[16px]"
              :class="i === current ? 'text-white' : 'text-body hover:text-ink'" @click="current = i">
              <AppIcon :name="s.icon" class="text-[18px] max-sm:hidden" />{{ s.label }}
            </button>
          </div>

          <div class="relative mt-6 lg:min-h-[208px] short:mt-4 short:min-h-[176px]" aria-live="polite">
            <Transition name="say" mode="out-in">
              <div :key="stage.id" class="max-lg:text-center lg:max-w-[540px]">
                <h2 class="text-[21px] font-black leading-[1.4] text-ink lg:text-[24px]">{{ stage.title }}</h2>
                <p class="mt-2.5 text-pretty text-[16px] leading-[1.75] text-body short:mt-1.5 short:leading-[1.65]">{{ stage.text }}</p>
                <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 max-lg:justify-center short:mt-4">
                  <button type="button" class="btn btn-lg max-sm:w-full" :style="{ '--face': stage.color, '--edge': stage.edge }" @click="actions[stage.primary.action]()">{{ primaryText }}<AppIcon name="arrow-right" /></button>
                  <button type="button" class="dot-link" @click="actions[stage.secondary.action]()">{{ stage.secondary.text }}</button>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </div>

      <StageTurntable v-model:current="current" :stages="stages" :features="stage.features" class="mx-auto max-w-[660px] short:max-w-[510px] max-lg:order-2 max-lg:-mt-2 max-lg:mb-3 max-lg:max-w-[400px]" />
    </div>

    <!-- 往下看：一個點、一個點往下亮 -->
    <div class="flex justify-center pt-1 max-lg:hidden">
      <button type="button" class="flex flex-col items-center gap-2.5 px-4 py-1 font-display text-[15px] text-body transition-colors hover:text-ink" @click="toSteps">了解運作方式<span aria-hidden="true" class="grid gap-1.5"><i v-for="n in 3" :key="n" class="cue size-1.5 rounded-full bg-brand" :style="{ animationDelay: `${n * 0.2}s` }"></i></span></button>
    </div>
  </section>
</template>

<style scoped>
.rise { animation: rise 0.8s var(--ease-out) both; }
@keyframes rise { from { opacity: 0; transform: translateY(26px); } }

.cue { animation: cue 1.8s ease-in-out infinite; }
@keyframes cue { 0%, 70%, 100% { opacity: 0.25; } 25% { opacity: 1; transform: scale(1.35); } }

.say-enter-active { transition: opacity 0.3s ease, transform 0.42s var(--ease-out); }
.say-leave-active { transition: opacity 0.12s ease; }
.say-enter-from { opacity: 0; transform: translateX(26px); }
.say-leave-to { opacity: 0; }
</style>
