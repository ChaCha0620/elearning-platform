<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import ModalHost from '../common/ModalHost.vue'
import CourseReason from '../course/CourseReason.vue'
import PrefsBar from './PrefsBar.vue'
import QuizDialog from './QuizDialog.vue'
import QuizReview from './QuizReview.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { getQuiz } from '../../utils/diagnosis.js'

/** 學習診斷：依關鍵字出題，答完把課程依適配度重排；已經有條件時顯示條件，可以修改或重新診斷 */
const props = defineProps({
  keyword: { type: String, default: '' },
  /* 診斷的範圍；題目的選項由這些課程產生 */
  courses: { type: Array, default: () => [] },
  autoStart: { type: Boolean, default: false }
})
const emit = defineEmits(['open', 'close', 'done'])
const { hasPrefs, rank } = useFit()
const { saveDiagnosis } = useDiagnosis()

const quiz = ref(null) // 正在作答的題組
const result = ref(null) // 剛做完的結果

function startQuiz() {
  quiz.value = getQuiz(props.keyword, props.courses)
  emit('open')
}
defineExpose({ startQuiz })

function finish(outcome) {
  saveDiagnosis(outcome)
  result.value = outcome.result || {}
  quiz.value = null
  emit('done')
}

function cancel() {
  if (!quiz.value) return
  quiz.value = null
  emit('close')
}

/* 換了關鍵字就收起結果；條件已經存起來，新的搜尋結果會照同一組條件排序 */
function reset() {
  cancel()
  result.value = null
}
watch(() => props.keyword, reset)
watch(hasPrefs, (on) => { if (!on) reset() })
onMounted(() => { if (props.autoStart && !hasPrefs.value) startQuiz() })

const top = computed(() => (result.value ? rank(props.courses).items[0] : null))
</script>

<template>
  <div>
    <!-- 邀請 -->
    <button v-if="!hasPrefs" type="button" @click="startQuiz"
      class="group relative flex w-full items-center gap-x-5 overflow-hidden rounded-[24px] bg-brand px-5 py-5 text-left text-white transition-shadow duration-300 hover:shadow-lg max-sm:gap-x-3.5 max-sm:rounded-[20px] max-sm:p-3.5 md:px-7">
      <span aria-hidden="true" class="absolute -right-10 -top-16 size-48 rounded-full bg-white/10 transition-transform duration-700 ease-(--ease-out) group-hover:scale-150"></span>
      <span class="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-[32px] text-brand max-sm:size-11 max-sm:rounded-xl max-sm:text-[26px]"><AppIcon name="compass-duotone" class="transition-transform duration-700 ease-(--ease-spring) group-hover:rotate-[140deg]" /></span>
      <span class="relative min-w-0 flex-1">
        <span class="block font-display text-[19px] max-sm:hidden">不確定哪門課最適合自己？</span>
        <span class="mt-1 block text-[15px] max-sm:hidden">回答幾個問題，從這 {{ courses.length }} 門課中找出最適合的</span>
        <span class="block font-display text-[16px] sm:hidden">哪門課最適合我？</span>
        <span class="mt-0.5 block text-[14px] sm:hidden">答幾題，從 {{ courses.length }} 門裡挑</span>
      </span>
      <span class="btn btn-light relative shrink-0 max-sm:min-h-10! max-sm:px-3.5! max-sm:text-[14px]!">開始診斷<AppIcon name="arrow-right" class="max-sm:hidden!" /></span>
    </button>

    <!-- 已經有條件：直接顯示並提供修改 -->
    <PrefsBar v-else-if="!result">
      <button type="button" class="btn btn-light btn-sm" @click="startQuiz">重新診斷</button>
    </PrefsBar>

    <!-- 結果 -->
    <section v-else aria-label="診斷結果" class="overflow-hidden rounded-[24px] bg-ok-soft">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-5 md:px-7">
        <span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-[30px] text-ok"><AppIcon name="seal-check-duotone" /></span>
        <div class="min-w-0 flex-1 basis-[240px]">
          <p role="status" class="font-display text-[20px] text-ink">診斷完成！</p>
          <p v-if="result.details" class="mt-1 text-[15px] text-body">
            你答對了 <b class="font-display font-normal text-ink">{{ result.correct }} / {{ result.total }}</b> 題，{{ result.title }}為：<b class="font-semibold text-ink">{{ result.levelLabel }}</b>
          </p>
          <p v-else class="mt-1 text-[15px] text-body">課程已依適配度排序，之後搜尋其他關鍵字也會照這組條件比對</p>
        </div>
        <button type="button" class="btn btn-light btn-sm" @click="startQuiz">重新測驗</button>
      </div>

      <QuizReview v-if="result.details" :details="result.details" class="mx-3 mb-3 rounded-[18px] bg-white/70 px-4 py-3 md:mx-4 md:px-5" />

      <div class="mx-3 mb-3 rounded-[18px] bg-white px-4 py-4 text-[15px] leading-[1.7] text-body md:mx-4 md:mb-4 md:px-5">
        <div v-if="top?.fit && top.fit.percent >= 60">
          <router-link :to="{ name: 'courseDetail', params: { id: top.course.id } }" class="font-display text-[17px] text-ink underline decoration-2 underline-offset-4 hover:text-ok"><AppIcon name="trophy-fill" class="mr-1.5 text-sun" />最推薦：{{ top.course.title }}</router-link>
          <span class="block">適配度 {{ top.fit.percent }}%，{{ top.fit.criteria.filter((c) => c.ok).slice(0, 2).map((c) => c.text).join('、') }}</span>
          <span v-if="top.fit.missing.length" class="mt-1 block text-warn"><AppIcon name="warning-circle-fill" class="mr-1" />開始前建議先學<template v-for="m in top.fit.missing" :key="m.id">「<router-link :to="{ name: 'courseDetail', params: { id: m.id } }" class="font-semibold underline underline-offset-4">{{ m.title }}</router-link>」</template></span>
          <CourseReason :course="top.course" class="mt-4" />
        </div>
        <p v-else-if="top?.fit">
          這裡的課都和你的條件有些距離。
          <router-link v-if="keyword" :to="{ name: 'search', query: { by: 'match' } }" class="font-semibold text-ok underline underline-offset-4">看全站最適合你的課</router-link>
        </p>
        <p v-else>這些課程你都已經擁有或已經會了，換個關鍵字找新課程吧</p>
      </div>
    </section>

    <ModalHost><QuizDialog v-if="quiz" :quiz="quiz" @close="cancel" @finish="finish" /></ModalHost>
  </div>
</template>
