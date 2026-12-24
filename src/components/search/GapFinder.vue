<script setup>
import { computed } from 'vue'
import CourseList from './CourseList.vue'
import SkillRater from '../skill/SkillRater.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { courses } from '../../data/courses.js'
import { domains, getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'

/** 依能力缺口選課：選方向 → 勾出現在會的 → 看哪些課最能補上 */
const emit = defineEmits(['select'])
const profile = useProfileStore()
const { rank } = useFit()
const { openLevelTest } = useDiagnosis()

const domain = computed(() => (profile.prefs?.domains?.length ? getDomain(profile.prefs.domains[0]) : null))

function choose(key) {
  if (domain.value?.key === key && profile.prefs.domains.length === 1) return
  /* 還沒說過程度就先當作新手，下面馬上可以改 */
  profile.updatePrefs({ domains: [key], level: 0, skills: [], interests: [], hints: [], source: 'gap' }, { assume: true })
}

const ranking = computed(() => rank(courses.filter((c) => c.category === domain.value?.name)))
const picks = computed(() => ranking.value.items.filter((i) => i.fit).slice(0, 6).map((i) => i.course))
</script>

<template>
  <div class="space-y-5">
    <section class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
      <h2 class="text-[16px] font-bold text-[#111]"><span class="mr-2 inline-grid size-6 place-items-center rounded-full bg-[#3672B5] text-[12px] text-white">1</span>想往哪個方向？</h2>
      <div class="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3">
        <button v-for="d in domains" :key="d.key" type="button" :aria-pressed="domain?.key === d.key" @click="choose(d.key)"
          class="flex min-h-14 items-center gap-3 rounded-xl border px-3 py-3 text-left text-[13px] font-semibold transition-all md:px-4 md:text-[14px]"
          :class="domain?.key === d.key ? 'border-[#1B3A5C] bg-[#EEF2F7] text-[#1B3A5C]' : 'border-[#E4E6EA] text-[#333] hover:border-[#C5CAD3] hover:bg-[#FAFBFC]'">
          <span class="grid size-8 shrink-0 place-items-center rounded-lg text-[13px] text-white" :style="{ background: d.color }"><i :class="d.icon"></i></span>{{ d.label }}
        </button>
      </div>
    </section>

    <template v-if="domain">
      <section class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
        <h2 class="text-[16px] font-bold text-[#111]"><span class="mr-2 inline-grid size-6 place-items-center rounded-full bg-[#3672B5] text-[12px] text-white">2</span>這些你現在會多少？</h2>
        <div class="mb-5 mt-1.5 flex flex-wrap items-center justify-between gap-x-4 text-[13px] text-[#666]">
          <p>照實選就好，下面的建議會立刻跟著變。上完課之後分數會自動往上加。</p>
          <button type="button" class="min-h-9 font-semibold text-[#3672B5] hover:underline" @click="openLevelTest(domain.key)">不確定？出題測測看</button>
        </div>
        <SkillRater :path="domain.key" />
      </section>

      <section class="space-y-4">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="text-[16px] font-bold text-[#111]"><span class="mr-2 inline-grid size-6 place-items-center rounded-full bg-[#3672B5] text-[12px] text-white">3</span>最能補上缺口的課</h2>
            <p class="mt-1.5 text-[13px] text-[#666]">依適配度排列，已經擁有或已經會的不會列出來</p>
          </div>
          <button type="button" class="min-h-9 text-[13px] font-semibold text-[#2D5F97] hover:underline" @click="emit('select', domain.name)">看{{ domain.label }}全部課程 →</button>
        </div>
        <CourseList v-if="picks.length" :courses="picks" :top-id="ranking.top" />
        <p v-else class="rounded-xl border border-dashed border-[#D9DDE4] bg-white p-8 text-center text-[14px] text-[#555]">這個領域的課你都已經擁有或已經會了</p>
      </section>
    </template>
  </div>
</template>
