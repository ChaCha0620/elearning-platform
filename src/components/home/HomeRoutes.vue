<script setup>
import { computed, ref } from 'vue'
import RouteLine from '../common/RouteLine.vue'
import { getDomain } from '../../data/learningPaths.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { careerOptions, isQuizComplete, rankCareers } from '../../utils/careerQuiz.js'
import { planRoute } from '../../utils/routePlan.js'

const learning = useLearningStore()
const { quiz } = useProfileStore()

/* 做過測驗的人，先看自己最適合的那一條 */
const career = ref(isQuizComplete(quiz?.answers) ? rankCareers(quiz.answers)[0].key : careerOptions[0].key)
const target = computed(() => careerOptions.find((c) => c.key === career.value))
const color = computed(() => getDomain(target.value.domain).color)
const route = computed(() => planRoute({ career: career.value }))
const states = { completed: 'done', 'in-progress': 'current' }
const stops = computed(() => route.value.stops.map((s) => ({ ...s, state: states[learning.enrolledCourse(s.course.id)?.status] })))
</script>

<template>
  <section aria-labelledby="routes-title" class="mx-auto w-full max-w-[1440px] px-4 pb-16 md:px-10 lg:px-16 lg:pb-24">
    <div class="rounded-[24px] bg-white p-5 md:p-9">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h2 id="routes-title" class="text-[15px] font-bold text-[#111]">我想成為</h2>
        <div class="flex flex-wrap gap-2" role="group" aria-labelledby="routes-title">
          <button v-for="c in careerOptions" :key="c.key" type="button" :aria-pressed="career === c.key"
            class="rounded-full px-4 py-2 text-[14px] font-bold transition-colors duration-150"
            :class="career === c.key ? 'text-white' : 'bg-[#EEF1F5] text-[#333] hover:bg-[#E0E5EC]'"
            :style="career === c.key ? { backgroundColor: color } : null" @click="career = c.key">{{ c.title }}</button>
        </div>
      </div>
      <RouteLine :key="career" class="mt-9 lg:mt-12" :stops="stops" :color="color" :terminal="target.title" />
      <div class="mt-9 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#E4E6EA] pt-5 text-[14px] text-[#444]">
        <p>{{ stops.length }} 門課、{{ route.hours }} 小時。每週學 5 小時，約 {{ route.weeks }} 週走完。</p>
        <router-link :to="{ name: 'search', query: { domain: target.domain } }" class="font-bold underline underline-offset-4" :style="{ color }">看{{ target.title }}的全部課程</router-link>
      </div>
    </div>
  </section>
</template>
