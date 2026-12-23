<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Footer from '../components/common/Footer.vue'
import Header from '../components/common/Header.vue'
import StepLine from '../components/common/StepLine.vue'
import { getQuiz, passScore } from '../data/courseQuizzes.js'
import { useAuthStore } from '../stores/auth.js'
import { useLearningStore } from '../stores/learning.js'

const route = useRoute()
const learning = useLearningStore()

const course = computed(() => learning.enrolledCourse(route.params.id))
const questions = computed(() => getQuiz(route.params.id) || [])
const ready = computed(() => course.value?.status === 'completed' && questions.value.length > 0)

/* 作答暫存在這個分頁：重新整理或切出去再回來，都接著原本那一題 */
const draftKey = `xyd-quiz-${useAuthStore().userId}-${route.params.id}`
const draft = JSON.parse(sessionStorage.getItem(draftKey) || 'null')
const index = ref(draft?.index ?? 0)
const answers = ref(draft?.answers.map((a) => a ?? undefined) ?? [])
watch([index, answers], () => {
  if (answers.value.length) sessionStorage.setItem(draftKey, JSON.stringify({ index: index.value, answers: answers.value }))
}, { deep: true })
const submitted = ref(false)
const current = computed(() => questions.value[index.value])
const answeredCount = computed(() => questions.value.filter((_, i) => answers.value[i] !== undefined).length)
const score = computed(() => questions.value.filter((q, i) => answers.value[i] === q.answer).length)
const need = computed(() => passScore(questions.value.length))
const passed = computed(() => score.value >= need.value)

function submit() {
  submitted.value = true
  sessionStorage.removeItem(draftKey)
  learning.saveQuizResult(course.value.id, score.value, questions.value.length, passed.value)
  window.scrollTo({ top: 0 })
}
function retry() {
  answers.value = []
  index.value = 0
  submitted.value = false
}
</script>

<template>
  <div class="flex min-h-screen flex-col pt-16">
    <Header />
    <main class="mx-auto w-full max-w-[760px] flex-1 px-5 pb-24 pt-6 md:pt-10">
      <router-link :to="{ name: 'courseDetail', params: { id: route.params.id } }" class="text-ink-2 hover:text-ink hover:underline"><i class="fa-solid fa-arrow-left mr-2 text-note"></i>{{ course?.title || '返回課程' }}</router-link>

      <section v-if="!ready" class="mt-8">
        <h1 class="page-title">{{ !course ? '尚未擁有這門課程' : questions.length ? '還不能參加測驗' : '這門課沒有結業測驗' }}</h1>
        <p class="page-desc">{{ !course ? '購買並上完課程後，就能參加結業測驗。' : questions.length ? `先上完全部章節，目前 ${course.completedChapters} / ${course.totalChapters} 章。` : '上完全部章節就能直接領取證書。' }}</p>
        <router-link class="btn mt-6" :to="course ? { name: 'coursePlayer', params: { id: course.id } } : { name: 'courseDetail', params: { id: route.params.id } }">{{ course ? '繼續上課' : '查看課程' }}</router-link>
      </section>

      <!-- 作答 -->
      <template v-else-if="!submitted">
        <h1 class="page-title mt-6">結業測驗</h1>
        <p class="page-desc">共 {{ questions.length }} 題，答對 {{ need }} 題通過，可以重考。</p>
        <StepLine class="mt-6" :total="questions.length" :current="index" />
        <Transition name="page" mode="out-in">
          <fieldset :key="index" class="mt-8">
            <legend class="sr-only">第 {{ index + 1 }} 題</legend>
            <h2 class="text-h2">{{ current.question }}</h2>
            <div class="mt-6 grid gap-3">
              <label v-for="(o, i) in current.options" :key="o" class="choice cursor-pointer has-[:checked]:border-ink has-[:checked]:bg-sun-soft has-[:checked]:font-bold has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-ink)]">
                <input v-model="answers[index]" type="radio" :name="`q${index}`" :value="i" class="size-[18px] shrink-0" />{{ o }}
              </label>
            </div>
          </fieldset>
        </Transition>
        <div class="mt-8 flex justify-between">
          <button type="button" class="btn btn-ghost" :disabled="index === 0" @click="index--">上一題</button>
          <button v-if="index < questions.length - 1" type="button" class="btn" :disabled="answers[index] === undefined" @click="index++">下一題</button>
          <button v-else type="button" class="btn" :disabled="answeredCount < questions.length" @click="submit">交卷</button>
        </div>
      </template>

      <!-- 成績 -->
      <template v-else>
        <section role="status" class="mt-8">
          <p class="display tabular-nums">{{ score }}<span class="text-h1 text-ink-2"> / {{ questions.length }}</span></p>
          <h1 class="page-title mt-4">{{ passed ? '通過測驗，證書已核發' : `還差 ${need - score} 題，看完解析再試一次` }}</h1>
          <div class="mt-6 flex flex-wrap gap-3">
            <router-link v-if="learning.certificate(course.id)" :to="{ name: 'certificate', params: { id: course.id } }" class="btn btn-lg">查看證書</router-link>
            <button type="button" class="btn btn-lg" :class="learning.certificate(course.id) && 'btn-ghost'" @click="retry">再考一次</button>
          </div>
        </section>
        <h2 class="section-title mt-14">解析</h2>
        <ol class="mt-2 divide-y divide-line border-y border-line">
          <li v-for="(q, i) in questions" :key="q.question" class="flex gap-4 py-5">
            <i class="fa-solid mt-1.5" :class="answers[i] === q.answer ? 'fa-check text-ok' : 'fa-xmark text-bad'" role="img" :aria-label="answers[i] === q.answer ? '答對' : '答錯'"></i>
            <div>
              <p class="font-bold">{{ i + 1 }}. {{ q.question }}</p>
              <p v-if="answers[i] !== q.answer" class="mt-1 text-bad">你的答案：{{ q.options[answers[i]] }}</p>
              <p class="mt-1 text-ok">正確答案：{{ q.options[q.answer] }}</p>
              <p class="mt-1 text-ink-2">{{ q.explain }}</p>
            </div>
          </li>
        </ol>
      </template>
    </main>
    <Footer />
  </div>
</template>
