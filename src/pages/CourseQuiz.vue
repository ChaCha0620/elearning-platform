<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import NextCourses from '../components/course/NextCourses.vue'
import { useFinalStep } from '../composables/useFinalStep.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { getCourse } from '../data/courses.js'
import { useAuthStore } from '../stores/auth.js'
import { useLearningStore } from '../stores/learning.js'
import { readDraft, saveDraft } from '../utils/draft.js'
import { focusOn } from '../utils/focus.js'
import { passScore } from '../utils/quizOptions.js'

const route = useRoute()
const learning = useLearningStore()

const course = computed(() => learning.enrolledCourse(route.params.id))
/* 答到一半離開，回來可以接著答 */
const draftKey = `xyd-quiz-${useAuthStore().userId}-${route.params.id}`
const draft = JSON.parse(readDraft(draftKey) || '{}')
const attempt = ref(draft.attempt || 0)
const questions = computed(() => getQuiz(route.params.id, attempt.value) || [])
const ready = computed(() => course.value?.status === 'completed' && questions.value.length > 0)

/* 還不能考的時候，說明原因並帶去該去的地方 */
const { finalOf } = useFinalStep()
const blocked = computed(() => {
  const params = { id: route.params.id }
  const { type, name, hint, label, to } = finalOf(route.params.id)
  if (!course.value) return { title: '尚未擁有這門課程', text: `加入並上完課程後，就能${type === 'work' ? '繳交' : '參加'}${name}。`, label: '查看課程', to: { name: 'courseDetail', params } }
  const title = type === 'work' ? '這門課用專案成果驗收' : '還不能參加測驗'
  if (course.value.status !== 'completed') return { title, text: `先上完全部章節，目前 ${course.value.completedChapters} / ${course.value.totalChapters} 章。`, label: '繼續上課', to: { name: 'coursePlayer', params } }
  return { title, text: `不用考試。${hint}。`, label, to }
})

const answers = ref(draft.answers || [])
const index = ref(Math.min(answers.value.length, questions.value.length - 1))
const submitted = ref(false)
const current = computed(() => questions.value[index.value])
const answeredCount = computed(() => questions.value.filter((_, i) => answers.value[i] !== undefined).length)
const score = computed(() => questions.value.filter((q, i) => answers.value[i] === q.answer).length)
const need = computed(() => passScore(questions.value.length))
const passed = computed(() => score.value >= need.value)

watch(answers, (list) => saveDraft(draftKey, list.length ? JSON.stringify({ attempt: attempt.value, answers: list }) : ''), { deep: true })

/* 交卷與重考都換了整個畫面，從最上面的標題接著看 */
const root = ref(null)
async function show(result) {
  submitted.value = result
  window.scrollTo({ top: 0 })
  await nextTick()
  focusOn(root.value.querySelector('h1'))
}
function submit() {
  learning.saveQuizResult(course.value.id, score.value, questions.value.length, passed.value)
  saveDraft(draftKey, '')
  show(true)
}
function retry() {
  answers.value = []
  index.value = 0
  attempt.value++
  show(false)
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#F8F9FA] pt-20">
    <Header />
    <main ref="root" class="mx-auto w-full max-w-[760px] flex-1 px-4 py-8 md:py-12">
      <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="inline-flex min-h-9 items-center text-[13px] font-medium text-[#555] hover:text-[#111]">
        <i class="fa-solid fa-chevron-left mr-1 text-[11px]"></i>返回課程
      </router-link>

      <section v-if="!ready" class="panel mt-6 py-14 text-center">
        <h1 class="text-[20px] font-black text-[#111]">{{ blocked.title }}</h1>
        <p class="mt-2 text-[14px] text-[#666]">{{ blocked.text }}</p>
        <router-link class="btn mt-5" :to="blocked.to">{{ blocked.label }}</router-link>
      </section>

      <!-- 作答 -->
      <template v-else-if="!submitted">
        <h1 class="page-title mt-4">結業測驗</h1>
        <p class="page-desc">{{ course.title }} · 共 {{ questions.length }} 題，答對 {{ need }} 題通過，可以重考</p>
        <div class="mt-6 h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
          <div class="h-full rounded-full bg-[#3672B5] transition-all duration-500" :style="{ width: (answeredCount / questions.length) * 100 + '%' }"></div>
        </div>
        <Transition name="page" mode="out-in" @enter="(el) => focusOn(el.querySelector('h2'))">
          <fieldset :key="index" class="panel mt-5">
            <legend class="sr-only">第 {{ index + 1 }} 題</legend>
            <p class="text-[13px] font-semibold text-[#3672B5]">第 {{ index + 1 }} / {{ questions.length }} 題</p>
            <h2 class="mt-2 text-[18px] font-bold leading-7 text-[#111]">{{ current.question }}</h2>
            <div class="mt-5 flex flex-col gap-3">
              <label v-for="(o, i) in current.options" :key="o"
                class="flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[14px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#3672B5]"
                :class="answers[index] === i ? 'border-[#3672B5] bg-[#EEF5FC] font-semibold text-[#1B3A5C]' : 'border-[#E4E6EA] text-[#333] hover:bg-[#F8F9FA]'">
                <input v-model="answers[index]" type="radio" :name="`q${index}`" :value="i" class="accent-[#3672B5]" />{{ o }}
              </label>
            </div>
          </fieldset>
        </Transition>
        <div class="mt-5 flex justify-between">
          <button class="btn btn-ghost" :disabled="index === 0" @click="index--">上一題</button>
          <button v-if="index < questions.length - 1" class="btn" :disabled="answers[index] === undefined" @click="index++">下一題</button>
          <button v-else class="btn" :disabled="answeredCount < questions.length" @click="submit">交卷</button>
        </div>
      </template>

      <!-- 成績 -->
      <template v-else>
        <section class="mt-5 rounded-2xl p-8 text-center" :class="passed ? 'bg-[#EAFAF1] text-[#1A5C3A]' : 'bg-[#FFF6E8] text-[#8A4B00]'">
          <p class="text-[48px] font-black leading-none">{{ score }} / {{ questions.length }}</p>
          <h1 class="mt-3 text-[20px] font-black">{{ passed ? '通過測驗，證書已核發' : `還差 ${need - score} 題，看完解析再試一次` }}</h1>
          <div class="mt-5 flex justify-center gap-3">
            <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="btn !bg-[#1A5C3A]"><i class="fa-solid fa-award"></i>查看證書</router-link>
            <button class="btn btn-ghost" @click="retry">再考一次</button>
          </div>
          <router-link v-if="passed" :to="{ name: 'skillMetrics' }" class="mt-4 inline-block min-h-9 py-2 text-[13px] font-bold underline underline-offset-2">看能力增加了多少</router-link>
        </section>
        <NextCourses v-if="passed" class="mt-6" :course="getCourse(course.id)" />
        <h2 class="mt-8 text-[16px] font-extrabold text-[#111]">解析</h2>
        <ol class="mt-3 flex flex-col gap-3">
          <li v-for="(q, i) in questions" :key="q.question" class="panel">
            <p class="text-[14px] font-bold text-[#111]">
              <i class="fa-solid mr-1.5" :class="answers[i] === q.answer ? 'fa-circle-check text-[#1A5C3A]' : 'fa-circle-xmark text-[#C0392B]'" :aria-label="answers[i] === q.answer ? '答對' : '答錯'"></i>{{ i + 1 }}. {{ q.question }}
            </p>
            <p v-if="answers[i] !== q.answer" class="mt-2 text-[13px] text-[#C0392B]">你的答案：{{ q.options[answers[i]] }}</p>
            <p class="mt-1 text-[13px] font-semibold text-[#1A5C3A]">正確答案：{{ q.options[q.answer] }}</p>
            <p class="mt-1 text-[13px] leading-5 text-[#555]">{{ q.explain }}</p>
          </li>
        </ol>
      </template>
    </main>
    <Footer />
  </div>
</template>
