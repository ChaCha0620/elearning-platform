<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CatArt from '../common/CatArt.vue'
import StepMatch from './StepMatch.vue'
import StepQuiz from './StepQuiz.vue'
import StepSchedule from './StepSchedule.vue'
import { useReveal } from '../../composables/useReveal.js'
import { TRY_INDEX } from '../../data/careerQuiz.js'
import { useProfileStore } from '../../stores/profile.js'
import { quizCta } from '../../utils/careerQuiz.js'
import { features } from '../../utils/features.js'
import { levelIn } from '../../utils/fit.js'

const emit = defineEmits(['open-quiz'])
const router = useRouter()
const profile = useProfileStore()
const { root, visible } = useReveal()

/* 第一步試答的那一題也算數：按下按鈕時存起來，測驗裡就不用再答一次 */
const answerOf = (q) => q?.answers?.[TRY_INDEX] ?? null
const tried = ref(answerOf(profile.quiz))
watch(() => profile.quiz, (q) => { tried.value = answerOf(q) })
const quiz = computed(() => (profile.quiz?.done || !tried.value ? profile.quiz : { ...profile.quiz, answers: { ...profile.quiz?.answers, [TRY_INDEX]: tried.value }, done: false }))
function openQuiz() {
  profile.quiz = quiz.value
  emit('open-quiz')
}

const domain = profile.prefs?.domains?.[0] || 'frontendDev'
const pick = ref({ domain, level: levelIn(profile.prefs, domain) ?? 0 })
const example = ref(null)

/* 用示範裡選的條件去找課；同一個領域其他設定都保留 */
function findCourses() {
  const { domain: d, level } = pick.value
  profile.updatePrefs({ domains: [d], levels: { ...profile.prefs?.levels, [d]: level }, source: 'home' })
  router.push({ name: 'search', query: { by: 'match' } })
}

const steps = computed(() => [
  {
    title: '精準測驗', cat: 'wow', color: '#7C3AED', edge: '#5320AC', tint: '#EFE8FF',
    desc: '8 題情境題找出你的潛在天賦；已經有方向的人，可以改做智慧診斷，直接找出技能缺口。各約 2 分鐘。',
    cta: quizCta(quiz.value, '開始 8 題測驗'), go: openQuiz
  },
  {
    title: '專屬推薦', cat: 'clap', color: '#3672B5', edge: '#28598F', tint: '#E1EDFB',
    /* 沒有 AI 的版本（GitHub Pages）只說做得到的事 */
    desc: features.ai
      ? '根據測驗結果，AI 系統即時生成你的個人化學習藍圖，提供精選課程路徑，並清楚說明每一步的學習目標與預計時程。'
      : '每門課都標出適配度，並寫明講師、適合誰、要先會什麼。基礎、進階、實戰自由挑選，組合由你決定。',
    cta: '用這組條件找課', go: findCourses
  },
  {
    title: '沉浸學習', cat: 'plan', color: '#0D8361', edge: '#0A6148', tint: '#DBF4E9',
    desc: '自動排進你有空的時段，照自身節奏前進。每上完一章，能力分數、成就徽章與折價券跟著累積。',
    cta: '安排我的課表', go: () => router.push({ name: 'schedule' })
  }
])
</script>

<template>
  <section id="home-how-it-works" ref="root" class="px-4 pt-20 md:px-8 lg:px-12 lg:pt-28">
    <div class="mx-auto max-w-[1280px]">
      <div class="flex flex-col gap-4 transition-all duration-700 ease-(--ease-out) lg:flex-row lg:items-end lg:justify-between" :class="!visible && 'translate-y-8 opacity-0'">
        <h2 class="text-[34px] font-black leading-[1.3] text-ink md:text-[52px]">三步驟，<br />找到你的學習藍圖。</h2>
        <p class="text-[16px] leading-[1.75] text-body lg:text-right">「學易點」不是另一個課程平台，<br />而是一套專屬於你的學習導航系統。<br class="max-lg:hidden" /><span class="font-semibold text-ink">每一步都可以直接在這裡試。</span></p>
      </div>

      <ol class="mt-10 grid gap-5 lg:mt-14 lg:gap-8">
        <li v-for="(s, i) in steps" :key="s.title" class="step grid gap-7 rounded-[28px] p-5 sm:p-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-14 lg:rounded-[40px] lg:p-10" :style="{ '--i': i, background: s.tint }">
          <div class="flex flex-col items-start lg:py-4 lg:pl-4">
            <span aria-hidden="true" class="font-display text-[56px] leading-none lg:text-[104px]" :style="{ color: s.color }">0{{ i + 1 }}</span>
            <h3 class="mt-3 text-[28px] font-black leading-[1.3] text-ink lg:mt-6 lg:text-[40px]">{{ s.title }}</h3>
            <p class="mt-3 max-w-[400px] text-[16px] leading-[1.8] text-body lg:text-[17px]">{{ s.desc }}</p>
            <button type="button" class="btn btn-lg mt-7 max-lg:hidden" :style="{ '--face': s.color, '--edge': s.edge }" @click="s.go">{{ s.cta }}<AppIcon name="arrow-right" /></button>
            <CatArt :pose="s.cat" class="-mb-14 -mt-6 ml-auto w-[250px] max-lg:hidden" />
          </div>
          <div class="flex flex-col justify-center rounded-[22px] bg-white p-4 shadow-md sm:p-7 lg:rounded-[28px] lg:p-8">
            <StepQuiz v-if="i === 0" v-model="tried" />
            <StepMatch v-else-if="i === 1" v-model:pick="pick" @top="example = $event" />
            <StepSchedule v-else-if="example" :course="example" />
          </div>
          <button type="button" class="btn btn-lg lg:hidden" :style="{ '--face': s.color, '--edge': s.edge }" @click="s.go">{{ s.cta }}<AppIcon name="arrow-right" /></button>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
/* 螢幕夠高時，下一步會疊到上一步上面 */
@media (min-width: 1024px) and (min-height: 760px) {
  .step { position: sticky; top: calc(92px + var(--i) * 18px); min-height: 600px; box-shadow: 0 -14px 40px -22px rgb(16 35 61 / 0.35); }
}
</style>
