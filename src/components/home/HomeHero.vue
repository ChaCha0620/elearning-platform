<script setup>
import { computed } from 'vue'
import RoutePlanner from './RoutePlanner.vue'
import { courses } from '../../data/courses.js'
import { domains } from '../../data/learningPaths.js'
import { useProfileStore } from '../../stores/profile.js'
import { isQuizComplete } from '../../utils/careerQuiz.js'

defineEmits(['open-quiz'])

const profile = useProfileStore()
const quizLabel = computed(() => {
  if (isQuizComplete(profile.quiz?.answers)) return '查看我的方向'
  return Object.keys(profile.quiz?.answers || {}).length ? '接著做方向測驗' : '開始方向測驗'
})
</script>

<template>
  <section class="mx-auto grid w-full max-w-[1440px] items-center gap-10 px-4 pb-16 pt-10 md:px-10 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-16 lg:px-16 lg:pb-24 lg:pt-14">
    <div>
      <h1 class="text-[clamp(42px,5vw,72px)] font-black leading-[1.16] tracking-[-0.03em] text-[#111] lg:max-xl:text-[44px]">
        找出你下一步<br><span class="text-[#3672B5]">該學什麼。</span>
      </h1>
      <p class="mt-6 max-w-[30em] text-[16px] leading-[1.9] text-[#444]">
        學易點把 {{ courses.length }} 門資訊與設計課程，整理成 {{ domains.length }} 條職涯路線。先幫你判斷方向，再把課排進你有空的時段，學到哪、還差多少，隨時看得到。
      </p>
      <div class="mt-8 flex flex-wrap items-center gap-3">
        <button type="button" class="btn !px-6 !py-3.5 !text-[15px]" @click="$emit('open-quiz')">{{ quizLabel }}</button>
        <router-link :to="{ name: 'search' }" class="btn btn-ghost !px-6 !py-3.5 !text-[15px]">瀏覽課程</router-link>
      </div>
      <p class="mt-4 text-[13px] text-[#5F6673]">測驗 8 題，約 2 分鐘，不用註冊。</p>
    </div>
    <RoutePlanner />
  </section>
</template>
