<script setup>
import { computed } from 'vue'
import DomainIcon from '../common/DomainIcon.vue'
import CourseList from './CourseList.vue'
import SkillRater from '../skill/SkillRater.vue'
import { useDiagnosis } from '../../composables/useDiagnosis.js'
import { useFit } from '../../composables/useFit.js'
import { useToast } from '../../composables/useToast.js'
import { courses } from '../../data/courses.js'
import { domains, getDomain } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'
import { spaced } from '../../utils/format.js'

/** 依能力缺口選課：選方向 → 勾出現在會的 → 看哪些課最能補上 */
const emit = defineEmits(['select'])
const profile = useProfileStore()
const { rank } = useFit()
const { openLevelTest } = useDiagnosis()
const { toast } = useToast()

const domain = computed(() => (profile.prefs?.domains?.length ? getDomain(profile.prefs.domains[0]) : null))

function choose(key) {
  if (domain.value?.key === key && profile.prefs.domains.length === 1) return
  const { prefs, selfSkills } = profile
  /* 還沒說過程度就先當作新手，下面馬上可以改 */
  profile.updatePrefs({ domains: [key], level: 0, skills: [], interests: [], hints: [], source: 'gap' }, { assume: true })
  /* 原本選了別的方向、想加強的能力或技術：說一聲，可以復原 */
  if (prefs?.domains?.length > 1 || prefs?.skills?.length || prefs?.interests?.length) {
    toast(`選課條件改成只看「${getDomain(key).label}」`, { group: 'prefs', action: '復原', onAction: () => { profile.prefs = prefs; profile.selfSkills = selfSkills } })
  }
}

const ranking = computed(() => rank(courses.filter((c) => c.category === domain.value?.name)))
const picks = computed(() => ranking.value.items.filter((i) => i.fit).slice(0, 6).map((i) => i.course))
</script>

<template>
  <div class="space-y-6">
    <section class="panel">
      <h2 class="panel-title flex items-center gap-3"><span class="grid size-8 place-items-center rounded-full bg-brand font-display text-[16px] text-white">1</span>想往哪個方向？</h2>
      <div class="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3">
        <button v-for="d in domains" :key="d.key" type="button" :aria-pressed="domain?.key === d.key" @click="choose(d.key)"
          class="group flex min-h-[72px] items-center gap-2 rounded-[18px] border-2 px-2.5 py-1.5 text-left font-display text-[15px] text-ink transition-colors md:px-4 md:text-[17px]"
          :class="domain?.key === d.key ? '' : 'border-line hover:border-line-strong'" :style="domain?.key === d.key ? { background: d.theme.light, borderColor: d.theme.vivid } : {}">
          <DomainIcon :domain="d.key" class="size-14 shrink-0 transition-transform duration-300 ease-(--ease-spring) group-hover:scale-112 max-sm:size-11" />{{ d.label }}
        </button>
      </div>
    </section>

    <template v-if="domain">
      <section class="panel">
        <h2 class="panel-title flex items-center gap-3"><span class="grid size-8 place-items-center rounded-full bg-brand font-display text-[16px] text-white">2</span>這些你現在會多少？</h2>
        <div class="mb-6 mt-2 flex flex-wrap items-center justify-between gap-x-4 text-[15px] text-body">
          <p>照實選就好，下面的建議會立刻跟著變。上完課之後分數會自動往上加。</p>
          <button type="button" class="dot-link" @click="openLevelTest(domain.key)">不確定？出題測測看</button>
        </div>
        <SkillRater :path="domain.key" />
      </section>

      <section>
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="flex items-center gap-3 text-[22px] text-ink"><span class="grid size-8 place-items-center rounded-full bg-brand font-display text-[16px] text-white">3</span>最能補上缺口的課</h2>
            <p class="mt-2 text-[15px] text-body">依適配度排列，已經擁有或已經會的不會列出來</p>
          </div>
          <button type="button" class="dot-link" @click="emit('select', domain.name)">看{{ spaced(domain.label) }}全部課程</button>
        </div>
        <CourseList v-if="picks.length" class="mt-5" :courses="picks" :top-id="ranking.top" />
        <p v-else class="panel mt-5 text-center text-[16px] text-body">這個領域的課你都已經擁有或已經會了</p>
      </section>
    </template>
  </div>
</template>
