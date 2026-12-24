<script setup>
import { computed, onMounted, ref } from 'vue'
import LevelTag from '../../components/common/LevelTag.vue'
import StudyHeatmap from '../../components/common/StudyHeatmap.vue'
import SkillRadar from '../../components/skill/SkillRadar.vue'
import SkillRater from '../../components/skill/SkillRater.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useDirection } from '../../composables/useDirection.js'
import { useFit } from '../../composables/useFit.js'
import { getLessons } from '../../data/curriculum.js'
import { domains, getDomain } from '../../data/domains.js'
import { useLearningStore } from '../../stores/learning.js'
import { duration, timeAgo } from '../../utils/format.js'
import { getCoursesForGap, getEstimatedGain, getGapAdvice, getHelpfulCourses, getPathInProgress, getPathMastery, getTopGaps, skillLevels } from '../../utils/skillAnalysis.js'

/* 分數一律由學習紀錄與自評算出，完成章節後會跟著變 */
const learning = useLearningStore()
const { user } = useFit()
const { path: preferred } = useDirection()
const { openLevelTest } = useDiagnosis()
const enrolled = computed(() => learning.enrolledCourses)

const path = ref(preferred.value)
const domain = computed(() => getDomain(path.value))
const dimensions = computed(() => user.value.dimensionsOf(path.value))
const mastery = computed(() => getPathMastery(dimensions.value))
const gaps = computed(() => getTopGaps(dimensions.value))
const inProgress = computed(() => getPathInProgress(path.value, enrolled.value))
const suggested = computed(() => getCoursesForGap(path.value, { enrolled: enrolled.value, user: user.value }))
const rating = ref(false)

const count = (status) => enrolled.value.filter((c) => c.status === status).length
const kpis = computed(() => [
  { label: '已完成課程', value: count('completed') },
  { label: '進行中課程', value: count('in-progress'), accent: true },
  { label: '總學習時數', value: Math.round(enrolled.value.reduce((s, c) => s + c.doneHours, 0) * 10) / 10, unit: '小時' }
])

const levelStyle = { 入門: 'bg-slate-100 text-slate-600', 初學: 'bg-purple-50 text-purple-700', 熟練: 'bg-blue-50 text-blue-700', 精通: 'bg-emerald-50 text-emerald-700', 大師: 'bg-amber-50 text-amber-800' }
const levelGuide = skillLevels.map((l, i) => ({ label: l.label, range: i ? `${l.min}–${skillLevels[i - 1].min - 1}` : `${l.min}+` })).reverse()
const statusOf = (d) => (d.current >= d.target ? '已達標' : d.pct >= 70 ? '接近目標，再加把勁' : d.pct >= 40 ? '持續學習中' : '建議開始探索此領域')
const pctStyle = (pct) => (pct >= 80 ? 'bg-emerald-50 text-emerald-700' : pct >= 50 ? 'bg-blue-50 text-blue-700' : 'bg-[#FFF1E0] text-[#92500A]')

/* 學習歷程：每天上了幾章，以及最近完成的章節 */
const history = computed(() => enrolled.value
  .flatMap((c) => Object.entries(learning.completions[c.id] || {}).map(([no, at]) => ({ course: c, no: Number(no), at })))
  .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  .map((h) => ({ ...h, lesson: getLessons(h.course.id).find((l) => l.no === h.no) })).filter((h) => h.lesson))

/* 進場後才把進度條拉到目標寬度，產生動畫 */
const animated = ref(false)
onMounted(() => requestAnimationFrame(() => { animated.value = true }))
</script>

<template>
  <div class="flex flex-col gap-6 md:gap-8">
    <header>
      <h1 class="page-title">能力指標</h1>
      <p class="page-desc">根據你的學習歷程，追蹤技能成長、找出能力缺口並取得補強建議。</p>
    </header>

    <dl class="grid grid-cols-3 gap-3 md:gap-5">
      <div v-for="k in kpis" :key="k.label" class="rounded-2xl border border-[#E4E6EA] bg-white p-3.5 md:p-6">
        <dt class="text-[12px] font-semibold text-[#666]">{{ k.label }}</dt>
        <dd class="mt-2 whitespace-nowrap text-[22px] font-extrabold leading-none md:text-[30px]" :class="k.accent ? 'text-[#3672B5]' : 'text-[#111]'">{{ k.value }}<span v-if="k.unit" class="ml-1 text-[12px] font-semibold text-[#666] md:text-[14px]">{{ k.unit }}</span></dd>
      </div>
    </dl>

    <section class="panel">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h2 class="text-[18px] font-bold text-[#111]">技能雷達</h2>
          <p class="mt-1 text-[14px] text-[#666]">選擇領域，查看各項技能的成長進度，以及離目標還有多遠。</p>
        </div>
        <div class="flex shrink-0 flex-col items-center gap-1" role="img" :aria-label="`${domain.label}掌握度 ${mastery}%`">
          <span class="relative grid size-16 place-items-center">
            <svg class="absolute inset-0 -rotate-90" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="#EEF2F7" stroke-width="3" />
              <circle cx="18" cy="18" r="15.5" fill="none" :stroke="domain.color" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="100"
                :stroke-dashoffset="animated ? 100 - mastery : 100" class="transition-all duration-[1200ms] ease-out" />
            </svg>
            <b class="text-[14px] font-extrabold text-[#111]">{{ mastery }}%</b>
          </span>
          <span class="text-[12px] font-medium text-[#666]">掌握度</span>
        </div>
      </div>

      <div class="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="領域">
        <button v-for="d in domains" :key="d.key" type="button" :aria-pressed="path === d.key" class="min-h-10 shrink-0 rounded-lg px-4 text-[14px] font-semibold transition-all duration-200"
          :class="path === d.key ? 'bg-[#1B3A5C] text-white shadow-md' : 'bg-[#EEF2F7] text-[#555] hover:bg-[#E1E5EB]'" @click="path = d.key"><i :class="d.icon" class="mr-1.5 text-[12px]"></i>{{ d.label }}</button>
      </div>

      <div v-if="rating" class="mt-6 rounded-xl bg-[#F8F9FA] p-4 md:p-6">
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p class="text-[14px] text-[#444]">照你現在會的程度選，完成課程之後分數會再往上加。</p>
          <span class="flex gap-3">
            <button type="button" class="btn btn-ghost" @click="openLevelTest(path)">出題測測看</button>
            <button type="button" class="btn" @click="rating = false">完成</button>
          </span>
        </div>
        <SkillRater :path="path" />
      </div>
      <div v-else class="mt-6 grid items-center gap-6 xl:grid-cols-2">
        <SkillRadar :dimensions="dimensions" :color="domain.color" :title="domain.label" />
        <ul class="flex flex-col gap-4 rounded-xl p-4 md:p-5" :style="{ backgroundColor: domain.color + '0F' }">
          <li v-for="d in dimensions" :key="d.key">
            <p class="flex items-center gap-2 text-[14px] font-medium text-[#333]">{{ d.label }}
              <span class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold" :class="levelStyle[d.level.label]">{{ d.level.label }}</span>
              <span class="ml-auto text-[12px] text-[#555]"><b :class="d.gap ? 'text-[#111]' : 'text-[#1A5C3A]'">{{ d.current }}</b> / {{ d.target }}</span>
            </p>
            <div class="relative mt-1.5 h-3 rounded-full bg-white">
              <span class="block h-full rounded-full transition-all duration-[1000ms] ease-out" :style="{ backgroundColor: domain.color, width: animated ? d.current + '%' : 0 }"></span>
              <span class="absolute -inset-y-0.5 w-0.5 bg-[#111]" :style="{ left: `calc(${d.target}% - 1px)` }" title="目標"></span>
            </div>
            <p class="mt-1 text-[12px]" :class="d.gap ? 'text-[#666]' : 'font-medium text-[#1A5C3A]'">{{ statusOf(d) }}</p>
          </li>
        </ul>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-[#F0F2F5] pt-4 text-[12px]">
        <span class="text-[#666]">等級參考：</span>
        <span v-for="l in levelGuide" :key="l.label" class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold" :class="levelStyle[l.label]">{{ l.label }} {{ l.range }}</span>
        <p v-if="!rating" class="ml-auto flex flex-wrap items-center gap-x-4 text-[13px] text-[#666]">和實際程度不一樣？
          <button type="button" class="min-h-9 font-semibold text-[#3672B5] hover:underline" @click="openLevelTest(path)">做程度測驗</button>
          <button type="button" class="min-h-9 font-semibold text-[#3672B5] hover:underline" @click="rating = true">自己調整</button>
        </p>
      </div>
    </section>

    <section v-if="inProgress.length" class="panel">
      <h2 class="text-[18px] font-bold text-[#111]">進行中的課程</h2>
      <p class="mt-1 text-[14px] text-[#666]">與「{{ domain.label }}」相關的進行中課程，完成後可提升對應技能。</p>
      <div class="mt-5 grid gap-4 xl:grid-cols-2">
        <router-link v-for="c in inProgress" :key="c.id" :to="{ name: 'courseDetail', params: { id: c.id } }" class="group flex gap-4 rounded-xl border border-[#E4E6EA] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <img :src="c.image" alt="" loading="lazy" class="h-24 w-28 shrink-0 rounded-lg bg-[#DDE3EA] object-cover sm:w-36" />
          <span class="min-w-0 flex-1">
            <span class="block text-[14px] font-bold leading-5 text-[#111] group-hover:text-[#2D5F97]">{{ c.title }}</span>
            <span class="mt-1.5 flex items-center gap-2 text-[12px] text-[#666]"><LevelTag :level="c.level" />{{ c.category }}</span>
            <span class="mt-2 flex justify-between text-[12px] text-[#555]"><span>完成 {{ c.progress }}%</span><span class="text-[#666]">剩餘 {{ duration(c.hoursLeft) }}</span></span>
            <span class="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]"><span class="block h-full rounded-full bg-[#3672B5]" :style="{ width: c.progress + '%' }"></span></span>
            <span class="mt-2 inline-flex items-center rounded-md bg-[#EEF2F7] px-2 py-0.5 text-[12px] font-semibold text-[#2D5F97]"><i class="fa-solid fa-bolt mr-1 text-[10px]"></i>強化：{{ c.boost }}</span>
          </span>
        </router-link>
      </div>
    </section>

    <section class="panel">
      <h2 class="text-[18px] font-bold text-[#111]">能力缺口與補強建議</h2>
      <p class="mt-1 text-[14px] text-[#666]">{{ gaps.length ? `「${domain.label}」裡，目前與目標差距最大的技能。` : `「${domain.label}」的能力都達標了，可以換個領域看看。` }}</p>

      <div class="mt-5 flex flex-col gap-4">
        <article v-for="g in gaps" :key="g.key" class="rounded-xl border border-[#F3E3B5] bg-[#FFFCF5] p-4 md:p-5">
          <div class="flex items-center gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#FDF0CF] text-[#92600A] max-sm:hidden"><i class="fa-solid fa-triangle-exclamation text-[14px]"></i></span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[14px] font-bold text-[#111]">{{ g.label }}</h3>
              <p class="text-[12px] text-[#666]">目前 <b class="text-[#333]">{{ g.current }}</b> ／ 目標 <b class="text-[#333]">{{ g.target }}</b><span class="ml-3">缺口 <b class="text-[#92500A]">{{ g.gap }}</b></span></p>
            </div>
            <span class="shrink-0 rounded-full px-3 py-1 text-[12px] font-bold" :class="pctStyle(g.pct)">達成 {{ g.pct }}%</span>
          </div>
          <div class="mt-3 h-2 overflow-hidden rounded-full bg-[#EDE7D8]"><div class="h-full rounded-full transition-all duration-700" :class="g.pct >= 80 ? 'bg-emerald-600' : g.pct >= 50 ? 'bg-[#3672B5]' : 'bg-[#F59E0B]'" :style="{ width: g.pct + '%' }"></div></div>
          <p class="mt-3 text-[14px] leading-[23px] text-[#444]">{{ getGapAdvice(path, g, enrolled) }}</p>

          <div v-if="getHelpfulCourses(path, g.key, enrolled).length" class="mt-3 flex flex-wrap gap-2.5">
            <router-link v-for="c in getHelpfulCourses(path, g.key, enrolled)" :key="c.id" :to="{ name: 'coursePlayer', params: { id: c.id } }" class="flex items-center gap-3 rounded-lg border border-[#E4E6EA] bg-white px-3 py-2.5 transition-colors hover:border-[#3672B5]">
              <img :src="c.image" alt="" loading="lazy" class="h-10 w-16 rounded bg-[#DDE3EA] object-cover" />
              <span>
                <span class="block text-[13px] font-bold text-[#111]">{{ c.title }}</span>
                <span class="mt-0.5 block text-[12px] text-[#555]">進度 {{ c.progress }}%・<b class="text-[#1A5C3A]">完成後預估 +{{ getEstimatedGain(c, path, g.key, g.base) }} 分</b></span>
              </span>
            </router-link>
          </div>
        </article>

        <article v-if="suggested.length" class="rounded-xl border border-[#F5D87A] bg-[#FFFBF0] p-4 md:p-5">
          <div class="flex flex-wrap items-center justify-between gap-x-4">
            <h3 class="text-[14px] font-bold text-[#111]"><i class="fa-solid fa-cart-plus mr-1.5 text-[12px] text-[#B45309]"></i>推薦課程 — 強化「{{ domain.label }}」</h3>
            <router-link :to="{ name: 'search', query: { by: 'gap' } }" class="inline-flex min-h-9 items-center text-[13px] font-semibold text-[#3672B5] hover:underline">依缺口選課 →</router-link>
          </div>
          <div class="mt-2 grid gap-3 md:grid-cols-3">
            <router-link v-for="s in suggested" :key="s.course.id" :to="{ name: 'courseDetail', params: { id: s.course.id } }" class="flex gap-3 rounded-lg border border-[#F3E3B5] bg-white p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <img :src="s.course.image" alt="" loading="lazy" class="h-12 w-16 shrink-0 rounded bg-[#DDE3EA] object-cover" />
              <span class="min-w-0">
                <span class="block text-[13px] font-bold leading-[18px] text-[#111]">{{ s.course.title }}</span>
                <span class="mt-1 flex items-center gap-2 text-[12px] font-bold text-[#92500A]"><LevelTag :level="s.course.level" />{{ s.course.price }}</span>
                <span class="mt-1 block text-[12px] leading-[17px] text-[#555]">「{{ s.gains[0].label }}」約 +{{ s.gains[0].gain }} 分<template v-if="s.gains.length > 1">，另有 {{ s.gains.length - 1 }} 項也會增加</template><template v-if="s.fit.missing.length">；先修還缺 {{ s.fit.missing.length }} 門</template></span>
              </span>
            </router-link>
          </div>
        </article>
      </div>
    </section>

    <section v-if="history.length" class="panel">
      <h2 class="text-[18px] font-bold text-[#111]">學習歷程</h2>
      <p class="mt-1 text-[14px] text-[#666]">本月完成 <b class="text-[#111]">{{ learning.completedThisMonth }}</b> 章，最長連續 <b class="text-[#111]">{{ learning.longestStreak }}</b> 天。</p>
      <div class="mt-5 grid gap-x-10 gap-y-6 xl:grid-cols-[minmax(0,420px)_1fr]">
        <div>
          <h3 class="mb-2 text-[13px] font-bold text-[#444]">每天完成的章節</h3>
          <StudyHeatmap :counts="learning.dailyCounts" />
        </div>
        <div>
          <h3 class="mb-2 text-[13px] font-bold text-[#444]">最近完成</h3>
          <ol class="border-l-2 border-[#E4E6EA]">
            <li v-for="h in history" :key="`${h.course.id}-${h.no}`" class="relative pb-3.5 pl-5 last:pb-0">
              <span class="absolute -left-[6px] top-[5px] size-2.5 rounded-full border-2 border-white bg-[#1A5C3A]"></span>
              <p class="text-[13px] font-semibold leading-5 text-[#222]">{{ h.lesson.label }} {{ h.lesson.title }}</p>
              <p class="text-[12px] text-[#666]">{{ h.course.title }} · {{ timeAgo(h.at) }}</p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  </div>
</template>
