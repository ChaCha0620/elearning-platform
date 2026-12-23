<script setup>
import CourseCover from '../../components/common/CourseCover.vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SkillRadar from '../../components/skill/SkillRadar.vue'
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

const pathList = Object.entries(pathSkills).map(([key, val]) => ({ key, ...val }))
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
  return { ...gap, best, toBuy, advice: best || toBuy ? '' : getGapAdvice(selectedPath.value, gap, enrolled.value) }
}))
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="page-title">能力指標</h1>
      <p class="page-desc">{{ summary }}</p>
    </header>

    <div class="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="選擇方向">
      <button v-for="p in pathList" :key="p.key" type="button" :aria-pressed="selectedPath === p.key" @click="selectedPath = p.key"
        class="shrink-0 rounded-full border px-4 py-2 text-[14px] font-semibold transition-colors"
        :class="selectedPath === p.key ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white' : 'border-[#D9DDE4] bg-white text-[#444] hover:border-[#3672B5]'">
        <i :class="p.icon" class="mr-1.5 text-[12px]"></i>{{ p.label }}
      </button>
    </div>

    <!-- 目前分數與目標 -->
    <section class="panel grid items-center gap-8 lg:grid-cols-2">
      <div>
        <h2 class="panel-title">整體掌握度 {{ pathMastery }}%</h2>
        <SkillRadar :dimensions="pathDimensions" :color="currentPathInfo.color" :title="currentPathInfo.label" class="mt-4" />
      </div>
      <div>
        <ul class="flex flex-col gap-5">
          <li v-for="dim in pathDimensions" :key="dim.key">
            <p class="flex items-baseline justify-between gap-3 text-[14px]">
              <span class="font-bold text-[#222]">{{ dim.label }}<span class="ml-2 text-[12px] font-medium text-[#5F6673]">{{ dim.level.label }}</span></span>
              <span class="shrink-0 text-[13px] text-[#5F6673]">
                <template v-if="dim.current >= dim.target"><i class="fa-solid fa-check mr-1 text-[#1A5C3A]"></i>已達標 </template><b class="text-[#111]">{{ dim.current }}</b> / {{ dim.target }}
              </span>
            </p>
            <div class="relative mt-2 h-2 rounded-full bg-[#E6EAF0]">
              <div class="h-full rounded-full transition-[width] duration-700 ease-out" :style="{ backgroundColor: currentPathInfo.color, width: Math.min(dim.current, 100) + '%' }"></div>
              <span class="absolute -top-1 h-4 w-0.5 bg-[#1B3A5C]" :style="{ left: dim.target + '%' }"></span>
            </div>
          </li>
        </ul>
        <p class="mt-6 text-[12px] leading-5 text-[#5F6673]">直線是目標分數。入門 0–19、初學 20–44、熟練 45–69、精通 70–89、大師 90 以上，分數只由完成的章節推算。</p>
      </div>
    </section>

    <!-- 缺口與下一步 -->
    <section>
      <h2 class="text-[20px] font-black tracking-[-0.02em] text-[#111]">{{ gaps.length ? '先補這幾項' : '這個方向已經達標' }}</h2>
      <p v-if="!gaps.length" class="mt-2 text-[14px] text-[#555]">可以換一個方向看看，或挑一門實戰課做作品。</p>
      <ul v-else class="mt-4 grid gap-4 lg:grid-cols-3">
        <li v-for="gap in gaps" :key="gap.key" class="panel flex flex-col">
          <p class="flex items-baseline justify-between gap-3"><b class="text-[15px] text-[#111]">{{ gap.label }}</b><span class="shrink-0 text-[13px] text-[#B45309]">還差 <b>{{ gap.gap }}</b> 分</span></p>
          <router-link v-if="gap.best" :to="{ name: 'coursePlayer', params: { id: gap.best.course.id } }" class="group mt-4 flex flex-1 items-center gap-3 rounded-[12px] border border-[#D9DDE4] p-3 transition-colors hover:border-[#3672B5]">
            <CourseCover :course-id="gap.best.course.id" compact class="h-11 w-14 shrink-0 rounded-[8px]" />
            <span class="min-w-0 flex-1 text-[13px] leading-5"><b class="block text-[#111]">{{ gap.best.course.title }}</b><span class="text-[#1A5C3A]">上完可以 +{{ gap.best.gain }} 分</span></span>
            <i class="fa-solid fa-chevron-right text-[12px] text-[#5F6673] transition-transform group-hover:translate-x-1"></i>
          </router-link>
          <router-link v-else-if="gap.toBuy" :to="{ name: 'courseDetail', params: { id: gap.toBuy.id } }" class="group mt-4 flex flex-1 items-center gap-3 rounded-[12px] border border-[#D9DDE4] p-3 transition-colors hover:border-[#3672B5]">
            <CourseCover :course-id="gap.toBuy.id" compact class="h-11 w-14 shrink-0 rounded-[8px]" />
            <span class="min-w-0 flex-1 text-[13px] leading-5"><b class="block text-[#111]">{{ gap.toBuy.title }}</b><span class="text-[#5F6673]">{{ gap.toBuy.price }}・</span><span class="text-[#1A5C3A]">上完可以 +{{ gap.toBuy.gain }} 分</span></span>
            <i class="fa-solid fa-chevron-right text-[12px] text-[#5F6673] transition-transform group-hover:translate-x-1"></i>
          </router-link>
          <p v-else class="mt-3 text-[13px] leading-[1.7] text-[#555]">{{ gap.advice }}</p>
        </li>
      </ul>
    </section>

    <!-- 還沒買、但對這個方向有幫助的課 -->
    <section v-if="recommendations.length">
      <h2 class="text-[20px] font-black tracking-[-0.02em] text-[#111]">接下來可以學</h2>
      <ul class="mt-4 grid gap-4 lg:grid-cols-3">
        <li v-for="c in recommendations" :key="c.id">
          <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="panel flex h-full gap-3 transition-colors hover:border-[#3672B5]">
            <CourseCover :course-id="c.id" compact class="h-14 w-16 shrink-0 rounded-[10px]" />
            <span class="min-w-0 text-[13px] leading-5"><b class="block text-[14px] text-[#111]">{{ c.title }}</b><span class="text-[#5F6673]">{{ c.level }}・{{ c.price }}</span><span v-if="c.reason" class="mt-1 block text-[#555]">{{ c.reason }}</span></span>
          </router-link>
        </li>
      </ul>
    </section>
  </div>
</template>
