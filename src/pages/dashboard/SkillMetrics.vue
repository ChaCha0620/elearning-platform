<script setup>
import LineBadge from '../../components/common/LineBadge.vue'
import StationCode from '../../components/common/StationCode.vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SkillRadar from '../../components/skill/SkillRadar.vue'
import { domains } from '../../data/learningPaths.js'
import { pathSkills } from '../../data/skills.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { isQuizComplete, rankCareers } from '../../utils/careerQuiz.js'
import {
  getCourseForGap, getEstimatedGain, getGapAdvice, getHelpfulCourses, getPathDimensions,
  getPathMastery, getPathRecommendations, getTopGaps
} from '../../utils/skillAnalysis.js'

/* 已購課程與進度一律讀學習紀錄，完成章節後分數會跟著變 */
const learning = useLearningStore()
const enrolled = computed(() => learning.enrolledCourses)

const pathList = Object.entries(pathSkills).map(([key, val]) => ({ key, ...val, line: domains.find((d) => d.label === val.label) }))
/* 預設顯示方向測驗的第一名；沒測過就顯示目前最強的方向 */
const { quiz } = useProfileStore()
const strongest = () => pathList.map((p) => ({ key: p.key, score: getPathMastery(getPathDimensions(p.key, enrolled.value)) }))
  .sort((a, b) => b.score - a.score)[0].key
const fallback = isQuizComplete(quiz?.answers) ? rankCareers(quiz.answers)[0].key : strongest()
/* 選的方向放在網址，重新整理或按上一頁都還在 */
const route = useRoute()
const router = useRouter()
const selectedPath = computed({
  get: () => (pathSkills[route.query.path] ? route.query.path : fallback),
  set: (path) => router.replace({ query: { path } })
})
const currentPathInfo = computed(() => pathSkills[selectedPath.value])

const pathDimensions = computed(() => getPathDimensions(selectedPath.value, enrolled.value))
const pathMastery = computed(() => getPathMastery(pathDimensions.value))
const topGaps = computed(() => getTopGaps(pathDimensions.value))
const recommendations = computed(() => getPathRecommendations(selectedPath.value, enrolled.value))

const summary = computed(() => {
  const count = (status) => enrolled.value.filter((c) => c.status === status).length
  const hours = Math.round(enrolled.value.reduce((sum, c) => sum + c.doneHours, 0) * 10) / 10
  return `完成 ${count('completed')} 門課，${count('in-progress')} 門進行中，共學了 ${hours} 小時。`
})

/* 每個缺口只給一個下一步：正在上的課裡，能補最多分的那一門 */
const gaps = computed(() => topGaps.value.map((gap) => {
  const best = getHelpfulCourses(selectedPath.value, gap.key, enrolled.value)
    .map((course) => ({ course, gain: getEstimatedGain(course, selectedPath.value, gap.key) }))
    .filter((c) => c.gain > 0).sort((a, b) => b.gain - a.gain)[0]
  const toBuy = best ? null : getCourseForGap(selectedPath.value, gap.key, enrolled.value)
  return { ...gap, best: best && { ...best.course, gain: best.gain }, toBuy, advice: best || toBuy ? '' : getGapAdvice(selectedPath.value, gap, enrolled.value) }
}))
</script>

<template>
  <div :style="{ '--line': currentPathInfo.color }">
    <header>
      <h1 class="page-title">能力指標</h1>
      <p class="page-desc">{{ summary }}</p>
    </header>

    <div class="mt-6 flex flex-wrap gap-2" role="group" aria-label="選擇方向">
      <button v-for="p in pathList" :key="p.key" type="button" :aria-pressed="selectedPath === p.key" class="chip !pl-1.5" @click="selectedPath = p.key"><LineBadge :line="p.line" :size="28" />{{ p.label }}</button>
    </div>

    <!-- 目前分數與目標 -->
    <section class="mt-10 grid items-center gap-x-14 gap-y-8 xl:grid-cols-2">
      <div>
        <h2 class="text-h2">整體掌握度 {{ pathMastery }}%</h2>
        <SkillRadar :dimensions="pathDimensions" :color="currentPathInfo.color" :title="currentPathInfo.label" class="mt-4" />
      </div>
      <div>
        <ul class="space-y-5">
          <li v-for="dim in pathDimensions" :key="dim.key">
            <p class="flex items-baseline justify-between gap-3">
              <span class="font-bold">{{ dim.label }}<span class="ml-2 text-note font-normal text-ink-3">{{ dim.level.label }}</span></span>
              <span class="shrink-0 tabular-nums text-ink-2"><span v-if="dim.current >= dim.target" class="mr-2 text-ok">已達標</span><b class="text-ink">{{ dim.current }}</b> / {{ dim.target }}</span>
            </p>
            <div class="relative mt-2">
              <div class="bar"><span :style="{ width: Math.min(dim.current, 100) + '%' }"></span></div>
              <span class="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded-[2px] bg-ink ring-2 ring-white" :style="{ left: dim.target + '%' }"></span>
            </div>
          </li>
        </ul>
        <p class="mt-6 text-note text-ink-3">直線是目標分數。入門 0–19、初學 20–44、熟練 45–69、精通 70–89、大師 90 以上，分數只由完成的章節推算。</p>
      </div>
    </section>

    <!-- 缺口與下一步 -->
    <section class="mt-14">
      <h2 class="section-title">{{ gaps.length ? '先補這幾項' : '這個方向已經達標' }}</h2>
      <p v-if="!gaps.length" class="mt-1 text-ink-2">可以換一個方向看看，或挑一門實戰課做作品。</p>
      <ul v-else class="mt-2 divide-y divide-line border-y border-line">
        <li v-for="gap in gaps" :key="gap.key" class="grid items-center gap-x-8 gap-y-2 py-4 md:grid-cols-[220px_minmax(0,1fr)]">
          <p><b>{{ gap.label }}</b><span class="ml-2 text-ink-2 md:ml-0 md:block">還差 {{ gap.gap }} 分</span></p>
          <router-link v-if="gap.best || gap.toBuy" :to="gap.best ? { name: 'coursePlayer', params: { id: gap.best.id } } : { name: 'courseDetail', params: { id: gap.toBuy.id } }" class="group flex items-center gap-4">
            <StationCode :course-id="(gap.best || gap.toBuy).id" />
            <span class="min-w-0 flex-1"><b class="group-hover:underline">{{ (gap.best || gap.toBuy).title }}</b><span class="block text-note text-ink-3">{{ gap.best ? '正在上的課' : gap.toBuy.price }}，上完可以 +{{ (gap.best || gap.toBuy).gain }} 分</span></span>
            <i class="fa-solid fa-arrow-right transition-transform duration-150 group-hover:translate-x-1"></i>
          </router-link>
          <p v-else class="text-ink-2">{{ gap.advice }}</p>
        </li>
      </ul>
    </section>

    <!-- 還沒買、但對這個方向有幫助的課 -->
    <section v-if="recommendations.length" class="mt-14">
      <h2 class="section-title">接下來可以學</h2>
      <ul class="mt-2 divide-y divide-line border-y border-line">
        <li v-for="c in recommendations" :key="c.id">
          <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="group flex items-center gap-4 py-4">
            <StationCode :course-id="c.id" />
            <span class="min-w-0 flex-1"><b class="group-hover:underline">{{ c.title }}</b><span class="block text-note text-ink-3">{{ c.level }}・{{ c.price }}<template v-if="c.reason">・{{ c.reason }}</template></span></span>
            <i class="fa-solid fa-arrow-right transition-transform duration-150 group-hover:translate-x-1"></i>
          </router-link>
        </li>
      </ul>
    </section>
  </div>
</template>
