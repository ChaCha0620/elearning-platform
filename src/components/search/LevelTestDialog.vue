<script setup>
import { computed, ref } from 'vue'
import QuizDialog from './QuizDialog.vue'
import QuizReview from './QuizReview.vue'
import CatArt from '../common/CatArt.vue'
import CourseArt from '../common/CourseArt.vue'
import FitRing from '../common/FitRing.vue'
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

/* 三個點：不熟、會一點、熟悉 */
const stepOf = (score) => 1 + (score >= 25) + (score >= 50)
const first = computed(() => (result.value ? getCoursesForGap(path, { enrolled: learning.enrolledCourses, user: user.value, count: 1 })[0] : null))
</script>

<template>
  <QuizDialog :quiz="quiz" @close="closeLevelTest" @finish="finish">
    <template #result>
      <div class="flex-1 overflow-y-auto border-t border-line bg-page px-5 py-6 md:px-8">
        <div class="flex items-center gap-2 overflow-hidden rounded-[24px] bg-ok-soft pr-5">
          <CatArt pose="cheer" class="w-[132px] shrink-0" />
          <div role="status">
            <p class="text-[15px] leading-[1.5] text-body">{{ result.title }}，<span class="whitespace-nowrap">答對 {{ result.correct }} / {{ result.total }} 題</span></p>
            <p class="mt-0.5 font-display text-[25px] leading-[1.3] text-ok">{{ result.levelLabel }}</p>
          </div>
        </div>

        <h3 class="mt-7 text-[18px] text-ink">各項能力</h3>
        <ul class="mt-3 grid gap-1 rounded-[20px] bg-white p-2 shadow-sm">
          <li v-for="s in result.skills" :key="s.id" class="flex min-h-12 items-center gap-3 px-3 text-[15px]">
            <span class="min-w-0 flex-1 text-ink">{{ s.label }}</span>
            <span class="flex items-center" aria-hidden="true">
              <template v-for="n in 3" :key="n"><span v-if="n > 1" class="h-1 w-5" :class="stepOf(s.score) >= n ? 'bg-brand' : 'bg-track'"></span><span class="size-3 rounded-full" :class="stepOf(s.score) >= n ? 'bg-brand' : 'bg-track'"></span></template>
            </span>
            <span class="w-16 text-right text-[14px] font-semibold" :class="s.score ? 'text-ink' : 'text-mute'">{{ ratingOf(s.score).label }}</span>
          </li>
        </ul>
        <p class="mt-3 text-[14px] leading-[1.6] text-mute">每項能力只考一兩題，是一個起點；覺得不準，隨時可以自己調整或再測一次。</p>

        <QuizReview :details="result.details" class="mt-2" />

        <router-link v-if="first" :to="{ name: 'courseDetail', params: { id: first.course.id } }" class="group mt-4 flex items-center gap-4 rounded-[24px] bg-white p-2.5 pr-5 shadow-sm transition-shadow hover:shadow-md" @click="closeLevelTest">
          <CourseArt :course="first.course" kind="thumb" class="h-[84px] w-[132px] shrink-0 rounded-[16px] max-sm:w-[96px]" />
          <span class="min-w-0 flex-1">
            <span class="block text-[14px] text-mute">照這個結果，可以從這門開始</span>
            <span class="mt-0.5 block font-display text-[18px] leading-[1.4] text-ink">{{ first.course.title }}</span>
            <span class="mt-0.5 block text-[14px] text-body">{{ first.course.level }}・{{ first.course.hours }} 小時・約補 {{ first.gain }} 分</span>
          </span>
          <FitRing :percent="first.fit.percent" :size="52" />
        </router-link>
      </div>

      <div class="flex shrink-0 justify-end border-t border-line px-5 pb-3 pt-4 md:px-8">
        <button type="button" data-autofocus class="btn btn-primary" @click="closeLevelTest">完成</button>
      </div>
    </template>
  </QuizDialog>
</template>
