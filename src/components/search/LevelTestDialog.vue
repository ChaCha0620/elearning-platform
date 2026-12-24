<script setup>
import { computed, ref } from 'vue'
import QuizDialog from './QuizDialog.vue'
import QuizReview from './QuizReview.vue'
import LevelTag from '../common/LevelTag.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { useLearningStore } from '../../stores/learning.js'
import { createLevelQuiz } from '../../utils/diagnosis.js'
import { ratingOf } from '../../utils/fit.js'
import { getCoursesForGap } from '../../utils/skillAnalysis.js'

/** 某個領域的程度測驗：測完更新這個領域的程度與各項能力，並建議從哪一門開始 */
const { levelTest, closeLevelTest, saveDiagnosis } = useDiagnosis()
const learning = useLearningStore()
const { user } = useFit()

const { path, onDone } = levelTest.value
const quiz = createLevelQuiz(path)
const result = ref(null)

function finish(outcome) {
  saveDiagnosis(outcome)
  result.value = outcome.result
  onDone?.(outcome.level)
}

const first = computed(() => (result.value ? getCoursesForGap(path, { enrolled: learning.enrolledCourses, user: user.value, count: 1 })[0] : null))
</script>

<template>
  <QuizDialog :quiz="quiz" @close="closeLevelTest" @finish="finish">
    <template #result>
      <div class="flex-1 overflow-y-auto px-5 py-6 md:px-7">
        <div class="flex items-center gap-4 rounded-2xl border border-[#D4EFDF] bg-gradient-to-r from-[#EAFAF1] to-[#F0FDF4] px-5 py-4">
          <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1A5C3A]/10 text-xl" aria-hidden="true">🎉</span>
          <div role="status">
            <p class="text-[13px] text-[#444]">{{ result.title }}，答對 {{ result.correct }} / {{ result.total }} 題</p>
            <p class="mt-0.5 text-[20px] font-black tracking-[-0.4px] text-[#1A5C3A]">{{ result.levelLabel }}</p>
          </div>
        </div>

        <h3 class="mt-6 text-[14px] font-bold text-[#111]">各項能力</h3>
        <ul class="mt-2 divide-y divide-[#F0F2F5]">
          <li v-for="s in result.skills" :key="s.id" class="flex items-center gap-3 py-2.5 text-[13px]">
            <span class="min-w-0 flex-1 font-medium text-[#333]">{{ s.label }}</span>
            <span class="flex gap-1" aria-hidden="true">
              <span v-for="n in 2" :key="n" class="h-2 w-6 rounded-full" :class="s.score >= n * 25 ? 'bg-[#3672B5]' : 'bg-[#E1E5EB]'"></span>
            </span>
            <span class="w-14 text-right text-[12px] font-semibold" :class="s.score ? 'text-[#1B3A5C]' : 'text-[#666]'">{{ ratingOf(s.score).label }}</span>
          </li>
        </ul>
        <p class="mt-2 text-[12px] leading-5 text-[#666]">每項能力只考一兩題，是一個起點；覺得不準，隨時可以自己調整或再測一次。</p>

        <QuizReview :details="result.details" class="mt-3" />

        <router-link v-if="first" :to="{ name: 'courseDetail', params: { id: first.course.id } }" class="mt-4 block rounded-xl border border-[#E4E6EA] p-4 transition-colors hover:border-[#1B3A5C]" @click="closeLevelTest">
          <span class="block text-[12px] font-semibold text-[#666]">照這個結果，可以從這門開始</span>
          <span class="mt-1.5 flex items-center gap-2.5">
            <LevelTag :level="first.course.level" />
            <span class="min-w-0 flex-1 text-[14px] font-bold leading-5 text-[#111]">{{ first.course.title }}</span>
            <span class="text-[14px] font-black" :style="{ color: first.fit.verdict.color }">{{ first.fit.percent }}%</span>
          </span>
          <span class="mt-1.5 block text-[12px] text-[#666]">適配度 {{ first.fit.percent }}%・{{ first.course.hours }} 小時・約補 {{ first.gain }} 分</span>
        </router-link>
      </div>

      <div class="flex justify-end border-t border-[#E5E7EB] px-5 py-4 md:px-7">
        <button type="button" data-autofocus class="btn" @click="closeLevelTest">完成</button>
      </div>
    </template>
  </QuizDialog>
</template>
