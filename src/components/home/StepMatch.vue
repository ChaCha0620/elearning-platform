<script setup>
import { computed, watch } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import FitRing from '../common/FitRing.vue'
import { useFit } from '../../composables/useFit.js'
import { courses } from '../../data/courses.js'
import { domains } from '../../data/domains.js'
import { rankByFit, userLevels } from '../../utils/fit.js'
import { getPathDimensions } from '../../utils/skillAnalysis.js'

/** 三步驟的第二步：換領域、換程度，推薦的前三門課馬上重新排序（和選課頁是同一套計算） */
const pick = defineModel('pick', { type: Object, required: true })
const emit = defineEmits(['top'])

const { user } = useFit()
const top = computed(() => {
  const { domain, level } = pick.value
  const prefs = { domains: [domain], level: null, levels: { [domain]: level }, skills: [], interests: [] }
  const base = { ...user.value, prefs, selfSkills: {} }
  return rankByFit(courses, { ...base, dimensionsOf: (path) => getPathDimensions(path, [], base) }).items.filter((i) => i.fit).slice(0, 3)
})
watch(top, (list) => emit('top', list[0].course), { immediate: true })
</script>

<template>
  <div>
    <p id="demo-domain" class="font-display text-[17px] text-ink">我想學</p>
    <div role="radiogroup" aria-labelledby="demo-domain" class="mt-3 flex flex-wrap gap-2">
      <button v-for="d in domains" :key="d.key" type="button" role="radio" :aria-checked="pick.domain === d.key" class="chip px-3.5! text-[14px]!" :style="{ '--chip': d.color }" @click="pick = { ...pick, domain: d.key }">{{ d.label }}</button>
    </div>
    <p id="demo-level" class="mt-5 font-display text-[17px] text-ink">我現在是</p>
    <div role="radiogroup" aria-labelledby="demo-level" class="mt-3 flex flex-wrap gap-2">
      <button v-for="l in userLevels" :key="l.value" type="button" role="radio" :aria-checked="pick.level === l.value" class="chip px-4! text-[14px]!" @click="pick = { ...pick, level: l.value }">{{ l.label }}</button>
    </div>

    <TransitionGroup name="list" tag="ol" class="relative mt-6 grid gap-2.5 border-t-2 border-dotted border-line-strong pt-5" aria-label="最適合的三門課">
      <li v-for="{ course: c, fit } in top" :key="c.id">
        <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="group flex items-center gap-3.5 rounded-2xl p-1.5 pr-3 transition-colors hover:bg-page max-sm:-mx-1.5 max-sm:gap-3 max-sm:pr-1.5">
          <CourseArt :course="c" kind="thumb" class="h-[62px] w-[98px] shrink-0 rounded-xl max-sm:h-[52px] max-sm:w-[72px]" />
          <span class="min-w-0 flex-1">
            <span class="block font-display text-[16px] leading-[1.4] text-ink max-sm:text-[15px]">{{ c.title }}</span>
            <span class="mt-0.5 block text-[14px] text-mute">{{ c.level }}<span class="max-sm:hidden">・{{ c.hours }} 小時</span>・{{ c.price }}</span>
          </span>
          <FitRing :percent="fit.percent" />
        </router-link>
      </li>
    </TransitionGroup>
  </div>
</template>
