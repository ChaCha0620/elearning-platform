<script setup>
import { computed, onMounted, ref, watch } from 'vue'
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
      class="relative block w-full overflow-hidden rounded-2xl border border-dashed border-[#C5CAD3] bg-gradient-to-r from-[#EEF2F7] to-[#F8F9FA] px-5 py-5 text-left transition-all duration-200 hover:border-[#1B3A5C]/40 hover:shadow-md md:px-7 md:py-6">
      <span class="pointer-events-none absolute -right-6 -top-6 size-28 rounded-full bg-[#1B3A5C]/5"></span>
      <span class="relative flex flex-wrap items-center justify-between gap-4">
        <span class="flex items-center gap-4">
          <span class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#1B3A5C]/10 text-xl">🧭</span>
          <span>
            <span class="block text-[15px] font-bold text-[#111]">不確定哪門課最適合自己？</span>
            <span class="mt-0.5 block text-[13px] text-[#666]">回答幾個問題，從這 {{ courses.length }} 門課中找出最適合的</span>
          </span>
        </span>
        <span class="shrink-0 rounded-lg bg-[#1B3A5C] px-5 py-2.5 text-[13px] font-semibold text-white">開始診斷</span>
      </span>
    </button>

    <!-- 已經有條件：直接顯示並提供修改 -->
    <PrefsBar v-else-if="!result">
      <button type="button" class="min-h-10 rounded-lg border border-[#C9D6E4] bg-white px-4 text-[13px] font-semibold text-[#1B3A5C] transition-colors hover:bg-[#F8F9FA]" @click="startQuiz">重新診斷</button>
    </PrefsBar>

    <!-- 結果 -->
    <section v-else aria-label="診斷結果" class="overflow-hidden rounded-2xl border border-[#D4EFDF] bg-gradient-to-r from-[#EAFAF1] to-[#F0FDF4]">
      <div class="flex flex-wrap items-start justify-between gap-3 px-5 py-5 md:px-7 md:py-6">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1A5C3A]/10 text-xl">🎉</div>
          <div>
            <p role="status" class="text-[16px] font-bold text-[#1A5C3A]">診斷完成！</p>
            <p v-if="result.details" class="mt-0.5 text-[13px] text-[#555]">
              你答對了 <span class="font-bold text-[#1B3A5C]">{{ result.correct }}</span> / {{ result.total }} 題，{{ result.title }}為：<span class="inline-block font-bold text-[#1B3A5C]">{{ result.levelLabel }}</span>
            </p>
            <p v-else class="mt-0.5 text-[13px] text-[#555]">課程已依適配度排序，之後搜尋其他關鍵字也會照這組條件比對</p>
          </div>
        </div>
        <button type="button" @click="startQuiz" class="min-h-9 shrink-0 rounded-lg border border-[#B9DFC9] bg-white px-4 text-[12px] font-medium text-[#1A5C3A] transition-colors hover:bg-[#EAFAF1]">重新測驗</button>
      </div>

      <QuizReview v-if="result.details" :details="result.details" class="border-t border-[#D4EFDF]/60 px-5 py-3 md:px-7" />

      <div class="border-t border-[#D4EFDF]/60 bg-white/60 px-5 py-4 text-[13px] text-[#333] md:px-7">
        <p v-if="top?.fit && top.fit.percent >= 60">
          <router-link :to="{ name: 'courseDetail', params: { id: top.course.id } }" class="font-bold text-[#1A5C3A] hover:underline">🏆 最推薦：{{ top.course.title }}</router-link>
          <span class="text-[#555]">（適配度 {{ top.fit.percent }}%，{{ top.fit.criteria.filter((c) => c.ok).slice(0, 2).map((c) => c.text).join('、') }}）</span>
          <span v-if="top.fit.missing.length" class="mt-1.5 block text-[#7A5008]">! 開始前建議先學<template v-for="m in top.fit.missing" :key="m.id">「<router-link :to="{ name: 'courseDetail', params: { id: m.id } }" class="font-semibold underline underline-offset-2">{{ m.title }}</router-link>」</template></span>
        </p>
        <p v-else-if="top?.fit">
          這裡的課都和你的條件有些距離。
          <router-link v-if="keyword" :to="{ name: 'search', query: { by: 'match' } }" class="font-bold text-[#1A5C3A] underline underline-offset-2">看全站最適合你的課</router-link>
        </p>
        <p v-else>這些課程你都已經擁有或已經會了，換個關鍵字找新課程吧</p>
      </div>
    </section>

    <Teleport to="body">
      <Transition name="page">
        <QuizDialog v-if="quiz" :quiz="quiz" @close="cancel" @finish="finish" />
      </Transition>
    </Teleport>
  </div>
</template>
