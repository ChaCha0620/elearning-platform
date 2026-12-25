<script setup>
import { computed, ref } from 'vue'
import CatArt from '../common/CatArt.vue'
import QuizDialog from '../search/QuizDialog.vue'
import QuizReview from '../search/QuizReview.vue'
import { useFit } from '../../composables/useFit.js'
import { getCourse } from '../../data/courses.js'
import { getUnitQuiz } from '../../data/unitQuizzes.js'
import { useLearningStore } from '../../stores/learning.js'
import { missingPrereqs } from '../../utils/fit.js'

/** 單元測驗：測完告訴使用者哪幾章還不熟。還沒買課的人也能做，用來判斷自己跟不跟得上（不留紀錄） */
const props = defineProps({
  courseId: { type: Number, required: true },
  /** useCourseContent 的單元，章節帶著學習狀態 */
  unit: { type: Object, required: true }
})
const emit = defineEmits(['close', 'open'])
const learning = useLearningStore()
const { user } = useFit()

const attempt = ref(0)
const quiz = computed(() => getUnitQuiz(props.courseId, props.unit.index, attempt.value))
const result = ref(null)
const owned = computed(() => learning.isOwned(props.courseId))
const weak = computed(() => props.unit.lessons.filter((l) => result.value?.weakLessons.includes(l.no)))
const prereqs = computed(() => (owned.value ? [] : missingPrereqs(getCourse(props.courseId), user.value)))

const message = computed(() => {
  if (!result.value.passed) return '先把還不熟的補起來，後面會輕鬆很多'
  return owned.value ? '基礎很穩，可以放心往下上' : '基礎很穩，跟得上這門課'
})

function finish(outcome) {
  if (owned.value) learning.saveQuizResult(`${props.courseId}-${props.unit.index}`, outcome.correct, outcome.total, outcome.passed)
  result.value = outcome
}
function retry() {
  result.value = null
  attempt.value++
}
</script>

<template>
  <QuizDialog :key="attempt" :quiz="quiz" @close="emit('close')" @finish="finish">
    <template #result>
      <div class="flex-1 overflow-y-auto border-t border-line bg-page px-5 py-6 md:px-8">
        <div class="flex items-center gap-2 overflow-hidden rounded-[24px] pr-5" :class="result.passed ? 'bg-ok-soft' : 'bg-warn-soft'">
          <CatArt :pose="result.passed ? 'cheer' : 'draw'" class="w-[132px] shrink-0" />
          <div role="status">
            <p class="text-[15px] text-body">答對 {{ result.correct }} / {{ result.total }} 題</p>
            <p class="mt-0.5 text-balance font-display text-[20px] leading-[1.4]" :class="result.passed ? 'text-ok' : 'text-warn'">{{ message }}</p>
          </div>
        </div>

        <template v-if="weak.length">
          <h3 class="mt-7 text-[18px] text-ink">{{ owned ? '可以回去看這幾章' : '這幾章會帶你複習' }}</h3>
          <ul class="mt-3 grid gap-1 rounded-[20px] bg-white p-2 shadow-sm">
            <li v-for="l in weak" :key="l.no" class="flex min-h-12 items-center gap-3 px-3 text-[15px] leading-[1.5]">
              <span class="min-w-0 flex-1 text-ink"><b class="mr-2 font-semibold text-brand-deep">{{ l.label }}</b>{{ l.title }}</span>
              <button v-if="l.status !== 'locked'" type="button" class="min-h-11 shrink-0 font-semibold text-brand-deep underline-offset-4 hover:underline" @click="emit('open', l.no)">{{ owned ? '去看' : '免費試看' }}</button>
            </li>
          </ul>
        </template>
        <p v-if="!result.passed && prereqs.length" class="mt-4 text-[15px] leading-[1.7] text-body">想從頭打底，可以先上<template v-for="c in prereqs" :key="c.id">「<router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="font-semibold text-brand-deep underline underline-offset-4" @click="emit('close')">{{ c.title }}</router-link>」</template></p>

        <QuizReview :details="result.details" class="mt-3" />
      </div>
      <div class="flex shrink-0 justify-end gap-3 border-t border-line px-5 pb-3 pt-4 md:px-8">
        <button type="button" class="btn btn-ghost" @click="retry">再測一次</button>
        <button type="button" data-autofocus class="btn btn-primary" @click="emit('close')">完成</button>
      </div>
    </template>
  </QuizDialog>
</template>
