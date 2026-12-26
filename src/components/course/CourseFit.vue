<script setup>
import { computed } from 'vue'
import FitRing from '../common/FitRing.vue'
import MiniCourse from '../common/MiniCourse.vue'
import CourseReason from './CourseReason.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { courses } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { describePrefs, userLevels } from '../../utils/fit.js'
import { spaced } from '../../utils/format.js'

/** 這門課適合你嗎：分數、五個條件的理由，分數不高時直接給更適合的選擇 */
const props = defineProps({ course: { type: Object, required: true } })
const profile = useProfileStore()
const { fit, hasPrefs, rank } = useFit()
const { openPrefs } = usePrefsDialog()
const { openLevelTest } = useDiagnosis()

const domain = computed(() => getDomain(props.course.category))
const result = computed(() => fit(props.course))
const known = computed(() => profile.isKnown(props.course.id))

/* 只問一題就能算：先用這門課的領域當作想學的方向 */
function setLevel(level) {
  profile.updatePrefs({ domains: [domain.value.key], level, source: 'manual' })
}

const better = computed(() => {
  if (!result.value || result.value.percent >= 60) return []
  const keys = profile.prefs.domains?.length ? profile.prefs.domains : [domain.value.key]
  const pool = courses.filter((c) => c.id !== props.course.id && keys.includes(getDomain(c.category).key))
  return rank(pool).items.filter((i) => i.fit?.percent >= 60).slice(0, 2)
})
</script>

<template>
  <section aria-labelledby="fit-title" class="panel">
    <!-- 已經會了 -->
    <div v-if="known" class="flex flex-wrap items-center gap-4">
      <span class="grid size-12 shrink-0 place-items-center rounded-full bg-ok-soft text-[20px] text-ok"><AppIcon name="check" /></span>
      <div class="min-w-0 flex-1 basis-[240px]">
        <h2 id="fit-title" class="panel-title">你標記過「已經會了」</h2>
        <p class="mt-0.5 text-[15px] text-body">推薦時會跳過這門課，並當作你已經具備它的內容。</p>
      </div>
      <button type="button" class="btn btn-ghost" @click="profile.toggleKnown(course.id)">取消標記</button>
    </div>

    <!-- 還沒有條件 -->
    <template v-else-if="!hasPrefs">
      <h2 id="fit-title" class="text-[24px] text-ink">這門課適合你嗎？</h2>
      <p class="mt-1.5 text-[15px] text-body">選一個最接近的，馬上算出適配度。你在{{ spaced(domain.label) }}的程度是？</p>
      <div class="mt-5 grid gap-3 sm:grid-cols-3">
        <button v-for="(l, i) in userLevels" :key="l.value" type="button" class="group flex items-center gap-4 rounded-[20px] border-2 border-line px-4 py-4 text-left transition-[border-color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft sm:flex-col sm:items-start sm:gap-3" @click="setLevel(l.value)">
          <span class="flex gap-1.5" aria-hidden="true"><span v-for="n in 3" :key="n" class="size-3 rounded-full transition-transform duration-300 ease-(--ease-spring) group-hover:scale-125" :class="n <= i + 1 ? 'bg-brand' : 'bg-track'"></span></span>
          <span><span class="block font-display text-[18px] text-ink">{{ l.label }}</span><span class="mt-0.5 block text-[14px] text-body">{{ l.desc }}</span></span>
        </button>
      </div>
      <div class="mt-4 flex flex-wrap items-center gap-x-8 gap-y-1 text-[15px] text-body">
        <p>不確定自己的程度？<button type="button" class="dot-link ml-1.5" @click="openLevelTest(domain.key)">花 3 分鐘測測看</button></p>
        <p>連方向都還沒決定？<router-link :to="{ name: 'search', query: { by: 'match' } }" class="dot-link ml-1.5">先做課程診斷</router-link></p>
      </div>
    </template>

    <!-- 適配度與理由 -->
    <template v-else>
      <div class="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
        <div class="flex shrink-0 items-center gap-5 md:w-[210px] md:flex-col md:gap-3 md:text-center">
          <span class="relative grid size-[128px] place-items-center max-md:size-[104px]">
            <FitRing :percent="result.percent" :size="128" class="max-md:scale-[0.81]" />
          </span>
          <div>
            <p class="text-[14px] text-body">適配度</p>
            <h2 id="fit-title" class="text-[22px]" :style="{ color: result.verdict.color }">{{ result.verdict.label }}</h2>
          </div>
        </div>
        <ul class="min-w-0 flex-1 divide-y-2 divide-dotted divide-line">
          <li v-for="c in result.criteria" :key="c.key" class="flex items-start gap-3 py-3 text-[15px] leading-[1.55]">
            <span class="grid size-6 shrink-0 place-items-center rounded-full text-[13px]" :class="c.ok ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn'"><AppIcon :name="c.ok ? 'check' : 'exclamation-mark'" /></span>
            <span class="w-10 shrink-0 font-display text-ink">{{ c.label }}</span>
            <span class="min-w-0 text-body">{{ c.text }}</span>
          </li>
        </ul>
      </div>

      <CourseReason :course="course" class="mt-6" />

      <div v-if="better.length" class="mt-6 rounded-[20px] bg-warn-soft p-4 md:p-5">
        <p class="font-display text-[16px] text-warn">照你的條件，這幾門會更適合</p>
        <ul class="mt-3 grid gap-2.5 sm:grid-cols-2">
          <li v-for="b in better" :key="b.course.id"><MiniCourse :course="b.course" :note="`${b.course.level}・${b.course.price}`" :percent="b.fit.percent" /></li>
        </ul>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-dotted border-line pt-4 text-[14px] text-body">
        <p class="min-w-0 flex-1 basis-[260px]">依你的條件計算：{{ describePrefs(profile.prefs).join('、') }}</p>
        <button type="button" class="dot-link" @click="openPrefs()">修改條件</button>
        <button type="button" class="dot-link" @click="profile.toggleKnown(course.id)">這門課我已經會了</button>
      </div>
    </template>
  </section>
</template>
