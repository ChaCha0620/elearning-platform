<script setup>
import { computed } from 'vue'
import SkillBar from './SkillBar.vue'
import { useFit } from '../../composables/useFit.js'
import { useProfileStore } from '../../stores/profile.js'
import { selfRatings } from '../../utils/fit.js'

/** 能力自評：改了就即時更新能力分數、整體程度與選課建議 */
const props = defineProps({ path: { type: String, required: true } })
const profile = useProfileStore()
const { user } = useFit()

const dimensions = computed(() => user.value.dimensionsOf(props.path))
const focused = computed(() => profile.prefs?.skills || [])
const idOf = (d) => `${props.path}.${d.key}`

/* 自評的平均對應整體程度，用來判斷課程是不是太難或太簡單 */
const levelFor = (average) => (average < 15 ? 0 : average < 45 ? 1 : 2)

function rate(dimension, value) {
  /* 沒選過的項目先照現在顯示的分數固定下來，才不會因為整體程度改變而跟著跳 */
  const scores = Object.fromEntries(dimensions.value.map((d) => [idOf(d), d.key === dimension.key ? value : d.base]))
  const values = Object.values(scores)
  const level = levelFor(values.reduce((s, v) => s + v, 0) / values.length)
  const prefs = profile.prefs || { skills: [], interests: [], source: 'gap' }
  const domains = prefs.domains?.includes(props.path) ? prefs.domains : [props.path]
  profile.applyDiagnosis({ prefs: { ...prefs, domains, level }, selfSkills: scores })
}

function toggleFocus(d) {
  const id = idOf(d)
  profile.updatePrefs({ skills: focused.value.includes(id) ? focused.value.filter((s) => s !== id) : [...focused.value, id] })
}
</script>

<template>
  <ul class="divide-y divide-[#F0F2F5]">
    <li v-for="d in dimensions" :key="d.key" class="grid gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_300px]">
      <div class="min-w-0">
        <div class="flex items-center justify-between gap-3">
          <p class="text-[14px] font-semibold text-[#222]">{{ d.label }}</p>
          <button type="button" :aria-pressed="focused.includes(idOf(d))" @click="toggleFocus(d)"
            class="min-h-8 shrink-0 rounded-full border px-3 text-[12px] font-medium transition-colors"
            :class="focused.includes(idOf(d)) ? 'border-[#92600A] bg-[#FFF9EC] text-[#7A5008]' : 'border-[#E4E6EA] text-[#666] hover:border-[#1B3A5C] hover:text-[#1B3A5C]'">
            {{ focused.includes(idOf(d)) ? '★ 最想加強' : '☆ 最想加強' }}
          </button>
        </div>
        <SkillBar class="mt-2.5" :current="d.current" :target="d.target" :label="d.label" />
        <p class="mt-1.5 text-[12px] text-[#666]">目前 {{ d.current }}・目標 {{ d.target }}<span v-if="d.gap">・還差 <b class="font-semibold text-[#92600A]">{{ d.gap }}</b></span><span v-else class="font-semibold text-[#1A5C3A]">・已達標</span></p>
      </div>
      <div role="radiogroup" :aria-label="`${d.label}的程度`" class="grid h-10 grid-cols-4 self-center rounded-lg bg-[#F0F2F5] p-1">
        <button v-for="r in selfRatings" :key="r.value" type="button" role="radio" :aria-checked="d.base === r.value" @click="rate(d, r.value)"
          class="rounded-md text-[12px] font-medium transition-all" :class="d.base === r.value ? 'bg-white text-[#1B3A5C] shadow-sm' : 'text-[#555] hover:text-[#111]'">{{ r.label }}</button>
      </div>
    </li>
  </ul>
</template>
