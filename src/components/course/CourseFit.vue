<script setup>
import { computed } from 'vue'
import LevelTag from '../common/LevelTag.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { usePrefsDialog } from '../../composables/usePrefsDialog.js'
import { courses } from '../../data/courses.js'
import { getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { describePrefs, userLevels } from '../../utils/fit.js'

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

const LENGTH = 2 * Math.PI * 38
</script>

<template>
  <section aria-labelledby="fit-title" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
    <!-- 已經會了 -->
    <div v-if="known" class="flex flex-wrap items-center gap-4">
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-[#D4EFE1] text-[#1A5C3A]"><i class="fa-solid fa-check"></i></span>
      <div class="min-w-0 flex-1 basis-[240px]">
        <h2 id="fit-title" class="text-[17px] font-extrabold text-[#111]">你標記過「已經會了」</h2>
        <p class="mt-0.5 text-[13px] text-[#666]">推薦時會跳過這門課，並當作你已經具備它的內容。</p>
      </div>
      <button type="button" class="btn btn-ghost" @click="profile.toggleKnown(course.id)">取消標記</button>
    </div>

    <!-- 還沒有條件 -->
    <template v-else-if="!hasPrefs">
      <h2 id="fit-title" class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">這門課適合你嗎？</h2>
      <p class="mt-1 text-[13px] text-[#666]">選一個最接近的，馬上算出適配度。你在{{ domain.label }}的程度是？</p>
      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        <button v-for="l in userLevels" :key="l.value" type="button" class="rounded-xl border-2 border-[#E4E6EA] bg-white px-4 py-3.5 text-left transition-all duration-200 hover:border-[#1B3A5C] hover:bg-[#EEF2F7]" @click="setLevel(l.value)">
          <span class="block text-[15px] font-bold text-[#111]">{{ l.label }}</span>
          <span class="mt-0.5 block text-[13px] text-[#666]">{{ l.desc }}</span>
        </button>
      </div>
      <div class="mt-3 flex flex-wrap gap-x-6 text-[13px] text-[#666]">
        <p>不確定自己的程度？<button type="button" class="min-h-8 font-semibold text-[#3672B5] hover:underline" @click="openLevelTest(domain.key)">花 3 分鐘測測看</button></p>
        <p>連方向都還沒決定？<router-link :to="{ name: 'search', query: { by: 'match' } }" class="inline-flex min-h-8 items-center font-semibold text-[#3672B5] hover:underline">先做課程診斷</router-link></p>
      </div>
    </template>

    <!-- 適配度與理由 -->
    <template v-else>
      <div class="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
        <div class="flex shrink-0 items-center gap-5">
          <div class="relative size-[104px]">
            <svg viewBox="0 0 90 90" class="size-full -rotate-90" aria-hidden="true">
              <circle cx="45" cy="45" r="38" fill="none" stroke="#E9ECF1" stroke-width="8" />
              <circle cx="45" cy="45" r="38" fill="none" :stroke="result.verdict.color" stroke-width="8" stroke-linecap="round" class="transition-all duration-700"
                :stroke-dasharray="LENGTH" :stroke-dashoffset="LENGTH * (1 - result.percent / 100)" />
            </svg>
            <p class="absolute inset-0 grid place-items-center text-[24px] font-black tracking-[-0.8px] text-[#111]">{{ result.percent }}%</p>
          </div>
          <div>
            <p class="text-[13px] text-[#666]">適配度</p>
            <h2 id="fit-title" class="text-[22px] font-black tracking-[-0.5px]" :style="{ color: result.verdict.color }">{{ result.verdict.label }}</h2>
          </div>
        </div>

        <ul class="min-w-0 flex-1 divide-y divide-[#F0F2F5]">
          <li v-for="c in result.criteria" :key="c.key" class="flex items-start gap-3 py-2 text-[14px] leading-[21px]">
            <span class="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full text-[10px]" :class="c.ok ? 'bg-[#D4EFE1] text-[#1A5C3A]' : 'bg-[#FFF1D6] text-[#92600A]'"><i class="fa-solid" :class="c.ok ? 'fa-check' : 'fa-exclamation'"></i></span>
            <span class="w-9 shrink-0 font-semibold text-[#111]">{{ c.label }}</span>
            <span class="min-w-0 text-[#444]">{{ c.text }}</span>
          </li>
        </ul>
      </div>

      <div v-if="better.length" class="mt-5 rounded-xl border border-[#F5D87A] bg-[#FFF9EC] p-4">
        <p class="text-[13px] font-bold text-[#7A5008]">照你的條件，這幾門會更適合</p>
        <ul class="mt-2 grid gap-2 sm:grid-cols-2">
          <li v-for="b in better" :key="b.course.id">
            <router-link :to="{ name: 'courseDetail', params: { id: b.course.id } }" class="flex items-center gap-2.5 rounded-lg border border-[#EBDCB4] bg-white px-3 py-2.5 transition-colors hover:border-[#1B3A5C]">
              <LevelTag :level="b.course.level" />
              <span class="min-w-0 flex-1 text-[13px] font-semibold leading-[18px] text-[#222]">{{ b.course.title }}</span>
              <span class="text-[13px] font-black" :style="{ color: b.fit.verdict.color }">{{ b.fit.percent }}%</span>
            </router-link>
          </li>
        </ul>
      </div>

      <div class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#F0F2F5] pt-4 text-[13px] text-[#666]">
        <p class="min-w-0 flex-1 basis-[260px]">依你的條件計算：{{ describePrefs(profile.prefs).join('、') }}</p>
        <button type="button" class="min-h-9 font-semibold text-[#3672B5] hover:underline" @click="openPrefs()">修改條件</button>
        <button type="button" class="min-h-9 font-semibold text-[#3672B5] hover:underline" @click="profile.toggleKnown(course.id)">這門課我已經會了</button>
      </div>
    </template>
  </section>
</template>
