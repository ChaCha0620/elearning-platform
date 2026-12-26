<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import AiNote from '../../components/common/AiNote.vue'
import AiWriting from '../../components/common/AiWriting.vue'
import CountUp from '../../components/common/CountUp.vue'
import CourseArt from '../../components/common/CourseArt.vue'
import DomainIcon from '../../components/common/DomainIcon.vue'
import DotTrack from '../../components/common/DotTrack.vue'
import MiniCourse from '../../components/common/MiniCourse.vue'
import StudyHeatmap from '../../components/common/StudyHeatmap.vue'
import SkillBar from '../../components/skill/SkillBar.vue'
import SkillRadar from '../../components/skill/SkillRadar.vue'
import SkillRater from '../../components/skill/SkillRater.vue'
import { useAiText } from '../../composables/useAiText.js'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useDirection } from '../../composables/useDirection.js'
import { useFit } from '../../composables/useFit.js'
import { getLessons } from '../../data/curriculum.js'
import { getCourse } from '../../data/courses.js'
import { domains, getDomain } from '../../data/domains.js'
import { useLearningStore } from '../../stores/learning.js'
import { useProfileStore } from '../../stores/profile.js'
import { userPayload } from '../../utils/aiPayload.js'
import { focusOn } from '../../utils/focus.js'
import { duration, keepUnits, timeAgo } from '../../utils/format.js'
import { rememberCover } from '../../utils/pageTransition.js'
import { getCoursesForGap, getEstimatedGain, getGapAdvice, getHelpfulCourses, getPathInProgress, getPathMastery, getTopGaps, skillLevels } from '../../utils/skillAnalysis.js'

/* 分數一律由學習紀錄與自評算出，完成章節後會跟著變 */
const learning = useLearningStore()
const profile = useProfileStore()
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
  { label: '進行中課程', value: count('in-progress') },
  { label: '總學習時數', value: Math.round(enrolled.value.reduce((s, c) => s + c.doneHours, 0) * 10) / 10, unit: '小時' }
])

const levelGuide = skillLevels.map((l, i) => ({ label: l.label, range: i ? `${l.min}–${skillLevels[i - 1].min - 1}` : `${l.min}+` })).reverse()
const statusOf = (d) => (d.current >= d.target ? '已達標' : d.pct >= 70 ? '接近目標，再加把勁' : d.pct >= 40 ? '持續學習中' : '建議開始探索此領域')
/* 手上能幫忙的課都上完之後，大約會到幾分 */
const afterCourses = (g) => Math.min(100, g.current + getHelpfulCourses(path.value, g.key, enrolled.value).reduce((s, c) => s + getEstimatedGain(c, path.value, g.key, g.base), 0))

/* 缺口由分數決定；學習建議先用規則寫的，想要更貼近自己的情況再請 AI 寫 */
const ai = useAiText('gaps', () => ({ path: path.value, hours: profile.prefs?.hours || profile.weeklyGoal, user: userPayload(user.value, enrolled.value) }))
const adviceFor = (g) => ai.text?.gaps.find((x) => x.key === g.key)?.advice ?? getGapAdvice(path.value, g, enrolled.value)
const said = ref(null)
async function advise() {
  ai.write()
  await nextTick()
  focusOn(said.value)
}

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
  <div class="grid grid-cols-1 gap-8">
    <header class="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <h1 class="page-title">能力指標</h1>
        <p class="page-desc">根據你的學習歷程，追蹤技能成長、找出能力缺口並取得補強建議。</p>
      </div>
      <dl class="flex gap-8">
        <div v-for="k in kpis" :key="k.label" class="flex flex-col-reverse">
          <dt class="text-[14px] text-mute">{{ k.label }}</dt>
          <dd class="whitespace-nowrap font-display text-[32px] leading-[1.2] text-ink">{{ k.value }}<span v-if="k.unit" class="ml-1 text-[15px]">{{ k.unit }}</span></dd>
        </div>
      </dl>
    </header>

    <!-- 六個領域是六個分頁，下面的顏色跟著換 -->
    <section class="overflow-hidden rounded-[28px] bg-white shadow-sm" aria-label="技能雷達">
      <div class="flex gap-1 overflow-x-auto px-2 pt-2 [scrollbar-width:none]" role="group" aria-label="領域">
        <button v-for="d in domains" :key="d.key" type="button" :aria-pressed="path === d.key" class="group grid min-w-[96px] flex-1 justify-items-center rounded-t-[22px] px-1 pb-3 pt-2 font-display text-[15px] transition-colors duration-300" :class="path === d.key ? 'text-ink' : 'text-body hover:text-ink'" :style="path === d.key ? { background: d.theme.light } : {}" @click="path = d.key">
          <DomainIcon :domain="d.key" class="size-[62px] transition-transform duration-300 ease-(--ease-spring) group-hover:scale-110" :class="path === d.key && 'scale-110'" />{{ d.label }}
        </button>
      </div>

      <div class="p-3 transition-colors duration-500 md:p-6" :style="{ background: domain.theme.light, '--d': domain.color }">
        <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-3 pb-5 pt-3">
          <div class="flex items-center gap-4">
            <p class="font-display text-ink"><span class="text-[52px] leading-none"><CountUp :key="path" :value="mastery" /></span><span class="text-[22px]">%</span></p>
            <div>
              <h2 class="text-[20px] leading-[1.35] text-ink">{{ domain.label }}掌握度</h2>
              <p class="text-[15px] text-body">{{ dimensions.length }} 項能力，{{ dimensions.filter((d) => !d.gap).length }} 項已達標</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <template v-if="rating">
              <button type="button" class="btn btn-light" @click="openLevelTest(path)">出題測測看</button>
              <button type="button" class="btn btn-primary" @click="rating = false"><AppIcon name="check" />完成</button>
            </template>
            <template v-else>
              <span class="mr-1 text-[15px] text-body max-lg:hidden">和實際程度不一樣？</span>
              <button type="button" class="btn btn-light" @click="openLevelTest(path)">做程度測驗</button>
              <button type="button" class="btn btn-light" @click="rating = true">自己調整</button>
            </template>
          </div>
        </div>

        <div v-if="rating" class="rounded-[22px] bg-white p-5 md:p-8">
          <p class="mb-6 text-[15px] text-body">照你現在會的程度選，完成課程之後分數會再往上加。</p>
          <SkillRater :path="path" />
        </div>
        <div v-else class="grid items-center gap-6 rounded-[22px] bg-white p-4 md:p-7 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:gap-10">
          <SkillRadar :dimensions="dimensions" :color="domain.color" :title="domain.label" />
          <ul class="grid gap-5">
            <li v-for="d in dimensions" :key="d.key">
              <p class="flex items-baseline justify-between gap-3 text-[15px]"><b class="font-semibold text-ink">{{ d.label }}<span class="ml-2 font-normal text-mute">{{ d.level.label }}</span></b><span class="shrink-0 text-mute"><b class="font-display text-[18px] font-normal text-ink">{{ d.current }}</b> / {{ d.target }}</span></p>
              <SkillBar class="mt-1.5" :current="animated ? d.current : 0" :target="d.target" :label="d.label" :color="domain.color" />
              <p class="mt-1.5 flex items-center gap-1 text-[14px]" :class="d.gap ? 'text-mute' : 'font-semibold text-ok'"><AppIcon v-if="!d.gap" name="check-circle-fill" class="text-[16px]" />{{ statusOf(d) }}</p>
            </li>
          </ul>
        </div>
        <p class="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-4 text-[14px] text-body">等級參考<span v-for="l in levelGuide" :key="l.label" class="whitespace-nowrap">{{ l.label }} {{ l.range }}</span></p>
      </div>
    </section>

    <section v-if="inProgress.length">
      <h2 class="text-[24px] text-ink">進行中的課程</h2>
      <p class="mt-1 text-[15px] text-body">與「{{ domain.label }}」相關，完成後可提升對應技能。</p>
      <div class="mt-4 grid gap-4 xl:grid-cols-2">
        <router-link v-for="c in inProgress" :key="c.id" :to="{ name: 'courseDetail', params: { id: c.id } }" class="group flex gap-4 rounded-[24px] bg-white p-2 pr-5 shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1 hover:shadow-lg" @click="rememberCover($event.currentTarget.querySelector('.art'))">
          <CourseArt :course="getCourse(c.id)" kind="thumb" class="w-[128px] shrink-0 rounded-[18px] sm:w-[160px]" />
          <span class="min-w-0 flex-1 py-2.5">
            <span class="block font-display text-[17px] leading-[1.4] text-ink">{{ c.title }}</span>
            <span class="mt-1.5 inline-flex items-center gap-1 rounded-full bg-sun px-2.5 py-1 text-[13px] font-semibold leading-[1.3] text-ink"><AppIcon name="lightning-fill" />強化 {{ c.boost }}</span>
            <DotTrack :groups="learning.unitProgress(c.id)" :color="domain.color" :size="9" class="mt-3 gap-1!" />
            <span class="mt-1.5 flex justify-between text-[14px] text-body"><span>完成 {{ c.progress }}%</span><span>還剩 {{ duration(c.hoursLeft) }}</span></span>
          </span>
        </router-link>
      </div>
    </section>

    <section>
      <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 class="text-[24px] text-ink">能力缺口與補強建議</h2>
          <p class="mt-1 text-[15px] text-body">{{ gaps.length ? `「${domain.label}」裡，目前與目標差距最大的技能。` : `「${domain.label}」的能力都達標了，可以換個領域看看。` }}</p>
        </div>
        <button v-if="ai.on && gaps.length && ai.status === 'idle'" type="button" class="btn btn-light" @click="advise"><AppIcon name="sparkle-fill" />請 AI 寫學習建議</button>
      </div>

      <div v-if="ai.on && gaps.length && ai.status !== 'idle'" ref="said" tabindex="-1" class="mt-4 rounded-[24px] bg-white p-5 shadow-sm outline-none md:p-7">
        <AiWriting v-if="ai.status === 'writing'" :message="['AI 正在看你的分數、', '手上的課和時間']" />
        <template v-else-if="ai.text">
          <h3 class="text-[18px] leading-[1.4] text-ink">先做這件事</h3>
          <p class="mt-2 text-[16px] leading-[1.8] text-body">{{ keepUnits(ai.text.first) }}</p>
        </template>
        <AiNote :ai="ai" basis="依你的能力分數、手上的課與每週時間；下面的建議也是" :class="ai.text && 'mt-3'" />
      </div>

      <div v-if="gaps.length" class="mt-4 grid gap-4 lg:grid-cols-3">
        <article v-for="g in gaps" :key="g.key" class="flex flex-col rounded-[24px] bg-white p-5 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <h3 class="text-[18px] leading-[1.4] text-ink">{{ g.label }}</h3>
            <p class="shrink-0 rounded-full bg-warn-soft px-3 py-1.5 font-display text-[14px] leading-none text-warn">還差 {{ g.gap }} 分</p>
          </div>
          <SkillBar class="mt-3.5" :current="g.current" :target="g.target" :after="afterCourses(g)" :label="g.label" :color="domain.color" />
          <p class="mt-2 flex justify-between text-[14px] text-mute"><span>目前 {{ g.current }}</span><span>目標 {{ g.target }}</span></p>
          <p class="mb-4 mt-3 text-[15px] leading-[1.65] text-body">{{ keepUnits(adviceFor(g)) }}</p>
          <div class="mt-auto grid gap-2">
            <MiniCourse v-for="c in getHelpfulCourses(path, g.key, enrolled)" :key="c.id" :course="getCourse(c.id)" :to="{ name: 'coursePlayer', params: { id: c.id } }" :note="`進度 ${c.progress}%，完成後約 +${getEstimatedGain(c, path, g.key, g.base)} 分`" />
          </div>
        </article>
      </div>

      <div v-if="suggested.length" class="mt-4 rounded-[28px] p-5 md:p-7" :style="{ background: domain.theme.light }">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h3 class="text-[20px] text-ink">推薦課程，強化「{{ domain.label }}」</h3>
          <router-link :to="{ name: 'search', query: { by: 'gap' } }" class="dot-link">依缺口選課</router-link>
        </div>
        <div class="mt-4 grid gap-4 md:grid-cols-3">
          <router-link v-for="s in suggested" :key="s.course.id" :to="{ name: 'courseDetail', params: { id: s.course.id } }" class="flex gap-3 rounded-[22px] bg-white p-2 shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg md:flex-col" @click="rememberCover($event.currentTarget.querySelector('.art'))">
            <CourseArt :course="s.course" mobile="thumb" :mobile-at="767" class="shrink-0 rounded-[16px] max-md:w-[112px] md:aspect-[8/5]" />
            <span class="flex min-w-0 flex-1 flex-col py-1.5 pr-2 md:px-2.5 md:pb-2.5">
              <span class="block font-display text-[17px] leading-[1.4] text-ink">{{ s.course.title }}</span>
              <span class="mt-1 text-[14px] text-mute">{{ s.course.level }}・{{ s.course.price }}</span>
              <span class="mt-2 text-[14px] leading-[1.55] text-body"><b class="font-semibold text-ink">{{ s.gains[0].label }} 約 +{{ s.gains[0].gain }} 分</b><template v-if="s.gains.length > 1">，另有 {{ s.gains.length - 1 }} 項也會增加</template><template v-if="s.fit.missing.length">；先修還缺 {{ s.fit.missing.length }} 門</template></span>
            </span>
          </router-link>
        </div>
      </div>
    </section>

    <section v-if="history.length" class="panel">
      <h2 class="panel-title">學習歷程</h2>
      <p class="mt-1 text-[15px] text-body">本月完成 <b class="font-display font-normal text-ink">{{ learning.completedThisMonth }}</b> 章，最長連續 <b class="font-display font-normal text-ink">{{ learning.longestStreak }}</b> 天</p>
      <div class="mt-6 grid gap-x-12 gap-y-8 xl:grid-cols-2">
        <div>
          <h3 class="mb-2 text-[17px] text-ink">每天完成的章節</h3>
          <StudyHeatmap :counts="learning.dailyCounts" />
        </div>
        <div>
          <h3 class="mb-3 text-[17px] text-ink">最近完成</h3>
          <ol>
            <li v-for="(h, i) in history" :key="`${h.course.id}-${h.no}`" class="relative flex gap-3.5 pb-4 last:pb-0">
              <span v-if="i < history.length - 1" class="absolute bottom-[-6px] left-[10px] top-3 w-1 bg-ok"></span>
              <span class="relative mt-px grid size-6 shrink-0 place-items-center rounded-full bg-ok text-[13px] text-white"><AppIcon name="check" /></span>
              <div class="min-w-0">
                <p class="text-[15px] font-semibold leading-[1.5] text-ink">{{ h.lesson.label }} {{ h.lesson.title }}</p>
                <p class="text-[14px] text-mute">{{ h.course.title }}・{{ timeAgo(h.at) }}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  </div>
</template>
