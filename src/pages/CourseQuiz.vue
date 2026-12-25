<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BackLink from '../components/common/BackLink.vue'
import CatArt from '../components/common/CatArt.vue'
import DotTrack from '../components/common/DotTrack.vue'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import NextCourses from '../components/course/NextCourses.vue'
import { useFinalStep } from '../composables/useFinalStep.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { getCourse } from '../data/courses.js'
import { getDomain } from '../data/domains.js'
import { useAuthStore } from '../stores/auth.js'
import { useLearningStore } from '../stores/learning.js'
import { readDraft, saveDraft } from '../utils/draft.js'
import { focusOn } from '../utils/focus.js'
import { scrollWay } from '../utils/motion.js'
import { passScore } from '../utils/quizOptions.js'

const route = useRoute()
const learning = useLearningStore()

const course = computed(() => learning.enrolledCourse(route.params.id))
const { theme, color } = getDomain(getCourse(route.params.id)?.category) || getDomain('uiuxDesign')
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
/* 換題後焦點放在題目上；題目捲到頁首後面時，捲回題目的開頭 */
function onQuestion(el) {
  focusOn(el.querySelector('h2'))
  if (el.getBoundingClientRect().top < 80) el.scrollIntoView({ behavior: scrollWay() })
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
  <div class="flex min-h-screen flex-col pt-20" :style="{ background: theme.light, '--c': color, '--deep': theme.ink }">
    <Header />
    <main ref="root" class="mx-auto w-full max-w-[860px] flex-1 px-4 pb-2 pt-6 md:pt-8 low:pt-5">
      <BackLink :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="btn-light" />

      <section v-if="!ready" class="mt-5 rounded-[32px] bg-white px-6 pb-12 pt-6 text-center shadow-sm">
        <CatArt :pose="course ? 'side' : 'void'" class="mx-auto mb-3 w-[240px]" />
        <h1 class="text-[26px] leading-[1.35] text-ink">{{ blocked.title }}</h1>
        <p class="mx-auto mt-2 max-w-[420px] text-[16px] leading-[1.7] text-body">{{ blocked.text }}</p>
        <router-link class="btn btn-primary btn-lg mt-6" :to="blocked.to">{{ blocked.label }}</router-link>
      </section>

      <!-- 作答 -->
      <template v-else-if="!submitted">
        <div class="mt-5 grid items-end gap-x-10 gap-y-3 md:grid-cols-[minmax(0,1fr)_300px] low:mt-3">
          <div>
            <h1 class="page-title">結業測驗</h1>
            <p class="mt-1 text-[16px] leading-[1.6] text-body">{{ course.title }}・共 {{ questions.length }} 題，答對 {{ need }} 題通過，可以重考</p>
          </div>
          <DotTrack :groups="[{ total: questions.length, done: answeredCount }]" color="var(--c)" off="#fff" cat :size="15" class="pb-2 pt-12 max-md:pt-14 low:-mt-6" />
        </div>
        <Transition name="step" mode="out-in" @enter="onQuestion">
          <fieldset :key="index" class="mt-5 rounded-[32px] bg-white p-5 shadow-sm md:p-10 low:mt-4 low:px-8 low:py-6 short:py-5">
            <legend class="sr-only">第 {{ index + 1 }} 題</legend>
            <p class="font-display text-[15px] text-(--deep)">第 {{ index + 1 }} / {{ questions.length }} 題</p>
            <h2 class="mt-1.5 text-[22px] leading-[1.5] text-ink outline-none! md:text-[26px]">{{ current.question }}</h2>
            <div class="mt-6 grid gap-3 low:mt-4 low:gap-2.5 short:gap-2">
              <label v-for="(o, i) in current.options" :key="o" class="flex min-h-[64px] cursor-pointer items-center gap-4 rounded-[20px] px-4 py-3 text-[17px] leading-[1.55] text-ink transition-[background-color,box-shadow,scale] duration-200 active:scale-[0.985] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand md:px-5 low:min-h-[56px] low:py-2 short:min-h-[50px] short:py-1"
                :class="answers[index] === i ? 'bg-(--c) text-white' : 'bg-page hover:bg-sunken'">
                <input v-model="answers[index]" type="radio" :name="`q${index}`" :value="i" class="sr-only" />
                <span class="grid size-10 shrink-0 place-items-center rounded-full bg-white font-display text-[17px] text-(--deep)" aria-hidden="true"><AppIcon v-if="answers[index] === i" name="check" /><template v-else>{{ String.fromCharCode(65 + i) }}</template></span>{{ o }}
              </label>
            </div>
          </fieldset>
        </Transition>
        <!-- 題目比畫面長時，按鈕留在底部 -->
        <div class="quiz-steps sticky bottom-0 z-10 -mx-4 mt-3 flex justify-between px-4 pb-3 pt-3" :style="{ background: `linear-gradient(transparent, ${theme.light} 14px)` }">
          <button type="button" class="btn btn-light btn-lg" :disabled="index === 0" @click="index--"><AppIcon name="arrow-left" />上一題</button>
          <button v-if="index < questions.length - 1" type="button" class="btn btn-lg" :disabled="answers[index] === undefined" @click="index++">下一題<AppIcon name="arrow-right" /></button>
          <button v-else type="button" class="btn btn-green btn-lg" :disabled="answeredCount < questions.length" @click="submit"><AppIcon name="check" />交卷</button>
        </div>
      </template>

      <!-- 成績 -->
      <template v-else>
        <section class="mt-5 rounded-[32px] bg-white px-6 pb-10 pt-5 text-center shadow-sm">
          <CatArt :pose="passed ? 'wow' : 'banana'" :burst="passed" class="arrive mx-auto mb-3 w-[230px]" />
          <!-- 答對幾題就亮幾個點 -->
          <div class="mt-2 flex justify-center gap-2.5" aria-hidden="true"><span v-for="(q, i) in questions" :key="q.question" class="grid size-9 place-items-center rounded-full text-[17px] text-white" :class="answers[i] === q.answer ? 'bg-ok' : 'bg-bad'"><AppIcon :name="answers[i] === q.answer ? 'check' : 'x'" /></span></div>
          <p class="mt-4 font-display text-[17px] text-body">答對 {{ score }} / {{ questions.length }} 題</p>
          <h1 class="mt-1 text-[28px] leading-[1.35] text-ink *:inline-block md:text-[36px]"><span>{{ passed ? '通過測驗，' : `還差 ${need - score} 題，` }}</span><span>{{ passed ? '證書已核發' : '看完解析再試一次' }}</span></h1>
          <div class="mt-6 flex flex-wrap justify-center gap-3 max-sm:*:w-full">
            <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="btn btn-green btn-lg"><AppIcon name="medal-duotone" class="text-[22px]" />查看證書</router-link>
            <button type="button" class="btn btn-lg" :class="passed ? 'btn-ghost' : 'btn-primary'" @click="retry">再考一次</button>
          </div>
          <router-link v-if="passed" :to="{ name: 'skillMetrics' }" class="dot-link mt-3">看能力增加了多少</router-link>
        </section>
        <NextCourses v-if="passed" class="mt-6" :course="getCourse(course.id)" />
        <h2 class="mt-10 text-[24px] text-ink">解析</h2>
        <ol class="mt-4 grid gap-3">
          <li v-for="(q, i) in questions" :key="q.question" class="flex gap-4 rounded-[24px] bg-white p-5 shadow-sm md:p-6">
            <AppIcon :name="answers[i] === q.answer ? 'check-circle-fill' : 'x-circle-fill'" :label="answers[i] === q.answer ? '答對' : '答錯'" class="mt-px shrink-0 text-[28px]" :class="answers[i] === q.answer ? 'text-ok' : 'text-bad'" />
            <div class="min-w-0 text-[15px] leading-[1.65]">
              <p class="font-display text-[17px] leading-[1.5] text-ink">{{ q.question }}</p>
              <p v-if="answers[i] !== q.answer" class="mt-2 text-bad">你的答案：{{ q.options[answers[i]] }}</p>
              <p class="mt-1 font-semibold text-ok">正確答案：{{ q.options[q.answer] }}</p>
              <p class="mt-1 text-body">{{ q.explain }}</p>
            </div>
          </li>
        </ol>
      </template>
    </main>
    <Footer />
  </div>
</template>

<style scoped>
.step-enter-active, .step-leave-active { transition: opacity 0.18s ease, transform 0.4s var(--ease-out); }
.step-leave-active { transition-duration: 0.14s, 0.16s; }
.step-enter-from { opacity: 0; transform: translateX(56px); }
.step-leave-to { opacity: 0; transform: translateX(-40px); }
.arrive { animation: arrive 0.7s var(--ease-spring) both; }
@keyframes arrive { from { opacity: 0; transform: translateY(50px) scale(0.7); } }
</style>
