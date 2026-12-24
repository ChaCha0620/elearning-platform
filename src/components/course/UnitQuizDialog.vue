<script setup>
import { computed, ref } from 'vue'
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
  /** useCourseContent 的單元，章節帶著解鎖狀態 */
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
  <Teleport to="body">
    <QuizDialog :key="attempt" :quiz="quiz" @close="emit('close')" @finish="finish">
      <template #result>
        <div class="flex-1 overflow-y-auto px-5 py-6 md:px-7">
          <div class="flex items-center gap-4 rounded-2xl border px-5 py-4" :class="result.passed ? 'border-[#D4EFDF] bg-gradient-to-r from-[#EAFAF1] to-[#F0FDF4]' : 'border-[#F5D87A] bg-[#FFFBEC]'">
            <span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl" aria-hidden="true">{{ result.passed ? '🎉' : '💪' }}</span>
            <div role="status">
              <p class="text-[13px] text-[#444]">答對 {{ result.correct }} / {{ result.total }} 題</p>
              <p class="mt-0.5 text-[17px] font-black leading-6" :class="result.passed ? 'text-[#1A5C3A]' : 'text-[#7A5008]'">{{ message }}</p>
            </div>
          </div>

          <template v-if="weak.length">
            <h3 class="mt-6 text-[14px] font-bold text-[#111]">{{ owned ? '可以回去看這幾章' : '這幾章會帶你複習' }}</h3>
            <ul class="mt-1 divide-y divide-[#F0F2F5]">
              <li v-for="l in weak" :key="l.no" class="flex min-h-11 items-center gap-3 py-1.5 text-[13px]">
                <span class="min-w-0 flex-1 text-[#333]"><b class="mr-2 font-semibold text-[#1B3A5C]">{{ l.label }}</b>{{ l.title }}</span>
                <button v-if="l.status !== 'locked'" type="button" class="min-h-9 shrink-0 font-semibold text-[#3672B5] hover:underline" @click="emit('open', l.no)">{{ owned ? '去看' : '免費試看' }}</button>
              </li>
            </ul>
          </template>
          <p v-if="!result.passed && prereqs.length" class="mt-3 text-[13px] leading-5 text-[#555]">想從頭打底，可以先上<template v-for="c in prereqs" :key="c.id">「<router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="font-semibold text-[#3672B5] underline underline-offset-2" @click="emit('close')">{{ c.title }}</router-link>」</template></p>

          <QuizReview :details="result.details" class="mt-4" />
        </div>
        <div class="flex justify-end gap-3 border-t border-[#E5E7EB] px-5 py-4 md:px-7">
          <button type="button" class="btn btn-ghost" @click="retry">再測一次</button>
          <button type="button" data-autofocus class="btn" @click="emit('close')">完成</button>
        </div>
      </template>
    </QuizDialog>
  </Teleport>
</template>
