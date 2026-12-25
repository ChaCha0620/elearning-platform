<script setup>
import { computed, ref } from 'vue'
import { quizQuestions } from '../../data/careerQuiz.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { rankCareers } from '../../utils/careerQuiz.js'

/** 三步驟的第一步：拿測驗裡真的一題來試，選了就看得到六個方向的分數怎麼變 */
const INDEX = 4
const question = quizQuestions[INDEX]

const profile = useProfileStore()
const picked = ref(profile.quiz?.answers?.[INDEX] ?? null)
const top = computed(() => rankCareers(picked.value ? { [INDEX]: picked.value } : {}).slice(0, 3).map((c) => ({ ...c, theme: getDomain(c.key).theme })))

/** 按下「接著答完」時才存起來，這一題之後就不用再答 */
defineExpose({
  save() {
    if (picked.value && !profile.quiz?.done) profile.quiz = { ...profile.quiz, answers: { ...profile.quiz?.answers, [INDEX]: picked.value }, done: false }
  }
})
</script>

<template>
  <div>
    <p class="text-[14px] text-mute">8 題裡的第 {{ INDEX + 1 }} 題</p>
    <h4 id="demo-quiz" class="mt-1 font-display text-[19px] leading-[1.45] text-ink md:text-[22px]">{{ question.title }}</h4>
    <div role="radiogroup" aria-labelledby="demo-quiz" class="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-3">
      <button v-for="o in question.options" :key="o.value" type="button" role="radio" :aria-checked="picked === o.value"
        class="flex min-h-[60px] items-center lg:min-h-[76px] lg:text-[16px] gap-2.5 rounded-2xl border-2 px-3 text-left max-sm:min-h-[52px] max-sm:justify-center font-display text-[15px] leading-tight transition-all duration-200 active:scale-95 md:px-4"
        :class="picked === o.value ? 'border-[#7C3AED] bg-[#F3EDFF] text-[#5320AC]' : 'border-line bg-white text-body hover:border-[#C9B6FF] hover:text-ink'" @click="picked = o.value">
        <AppIcon :name="o.icon" class="text-[24px] max-sm:hidden" />{{ o.label }}
      </button>
    </div>

    <div class="mt-6 border-t-2 border-dotted border-line-strong pt-5 lg:mt-8 lg:pt-7">
      <p class="flex items-center justify-between text-[14px] text-mute" role="status"><span>{{ picked ? '只看這一題，你偏向' : '選一個，看看方向怎麼變' }}</span><span class="max-sm:hidden">六個方向取前三</span></p>
      <TransitionGroup name="list" tag="ul" class="relative mt-3 grid gap-3 lg:mt-5 lg:gap-5">
        <li v-for="c in top" :key="c.key" class="grid grid-cols-[112px_1fr_40px] items-center gap-3">
          <span class="truncate font-display text-[15px] text-ink">{{ c.title }}</span>
          <span class="h-3 overflow-hidden rounded-full bg-track"><span class="block h-full rounded-full transition-[width] duration-700 ease-(--ease-out)" :style="{ width: picked ? c.match + '%' : '0%', background: c.theme.vivid }"></span></span>
          <span class="text-right font-display text-[15px] text-body">{{ picked ? c.match : '–' }}</span>
        </li>
      </TransitionGroup>
    </div>
  </div>
</template>
