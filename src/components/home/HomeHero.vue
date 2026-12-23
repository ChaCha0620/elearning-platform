<script setup>
import { computed } from 'vue'
import { useProfileStore } from '../../stores/profile.js'
import { isQuizComplete } from '../../utils/careerQuiz.js'

defineEmits(['open-quiz'])

const profile = useProfileStore()
const quizLabel = computed(() => {
  if (isQuizComplete(profile.quiz?.answers)) return '查看我的方向'
  return Object.keys(profile.quiz?.answers || {}).length ? '接著做方向測驗' : '做 2 分鐘方向測驗'
})
</script>

<template>
  <section class="bg-sun">
    <div class="wrap pb-10 pt-10 md:pb-14 md:pt-16">
      <!-- 標題剛好排滿一行（手機兩行），字級跟著容器寬度走 -->
      <div class="@container"><h1 class="text-[16.4cqw] font-extrabold leading-[1.16] md:whitespace-nowrap md:text-[9.96cqw]">找出你下一步<br class="md:hidden">該學什麼</h1></div>
      <div class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 md:mt-8">
        <button type="button" class="btn btn-lg" @click="$emit('open-quiz')">{{ quizLabel }}</button>
        <p class="text-lead">回答 8 個問題，知道適合的方向，再一站一站往前學。</p>
      </div>
    </div>
  </section>
</template>
