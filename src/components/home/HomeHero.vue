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
  <section class="mx-auto grid w-full max-w-[1440px] items-end gap-x-16 gap-y-6 px-4 pb-10 pt-10 md:px-10 lg:grid-cols-[1.5fr_1fr] lg:px-16 lg:pb-14 lg:pt-16">
    <h1 class="text-[clamp(40px,6vw,84px)] font-black leading-[1.14] tracking-[-0.03em] text-[#111]">
      找出你下一步<br>該學什麼。
    </h1>
    <div>
      <p class="max-w-[24em] text-[17px] leading-[1.8] text-[#444]">回答 8 個問題，找到適合的方向，再照著路線一站一站學。</p>
      <button type="button" class="btn mt-6 !px-7 !py-4 !text-[16px]" @click="$emit('open-quiz')">{{ quizLabel }}</button>
    </div>
  </section>
</template>
