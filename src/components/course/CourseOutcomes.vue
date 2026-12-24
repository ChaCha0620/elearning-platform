<script setup>
import { computed } from 'vue'
import SkillBar from '../skill/SkillBar.vue'
import { useFit } from '../../composables/useFit.js'
import { getDomain } from '../../data/domains.js'
import { coursePathImpact } from '../../data/skills.js'

/** 學完能做到什麼、會留下的作品，以及能力分數預估會增加多少 */
const props = defineProps({ course: { type: Object, required: true } })
const { user } = useFit()

const domain = computed(() => getDomain(props.course.category))
/* 先列本領域，其他領域有明顯幫助才列 */
const gains = computed(() =>
  Object.entries(coursePathImpact[props.course.id] || {})
    .flatMap(([path, impact]) => user.value.dimensionsOf(path).map((d) => {
      const after = Math.min(100, Math.round(d.current + (impact[d.key] || 0) * (1 - d.base / 100)))
      return { id: path + d.key, main: path === domain.value.key, domain: getDomain(path), ...d, after, gain: after - d.current }
    }))
    .filter((d) => d.gain >= (d.main ? 3 : 10))
    .sort((a, b) => b.main - a.main || b.gain - a.gain)
    .slice(0, 5))
</script>

<template>
  <section aria-labelledby="outcome-title" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
    <h2 id="outcome-title" class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">學完你能做到</h2>
    <ol class="mt-4 grid gap-3 md:grid-cols-3">
      <li v-for="(o, i) in course.outcomes" :key="o" class="rounded-xl bg-[#F8F9FA] p-4">
        <span class="text-[13px] font-black text-[#3672B5]">0{{ i + 1 }}</span>
        <p class="mt-1 text-[14px] font-semibold leading-[21px] text-[#222]">{{ o }}</p>
      </li>
    </ol>
    <p class="mt-3 flex items-start gap-3 rounded-xl border border-dashed border-[#C9D3DE] bg-[#F7F9FB] px-4 py-3 text-[14px] leading-[21px] text-[#333]">
      <i class="fa-solid fa-folder-open mt-1 text-[13px] text-[#1B3A5C]"></i><span>會留下的作品：<b class="font-bold text-[#111]">{{ course.work }}</b></span>
    </p>

    <template v-if="gains.length">
      <div class="mt-8 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">能力會增加多少</h2>
        <p class="text-[12px] text-[#666]"><span class="mr-1 inline-block h-2 w-4 rounded-full bg-[#3672B5] align-middle"></span>目前 <span class="ml-2 mr-1 inline-block h-2 w-4 rounded-full align-middle" style="background: repeating-linear-gradient(135deg, #3672B5 0 3px, #3672B555 3px 6px)"></span>上完後 <span class="ml-2 mr-1.5 inline-block h-3 w-0.5 bg-[#111] align-middle"></span>目標</p>
      </div>
      <ul class="mt-4 space-y-3.5">
        <li v-for="d in gains" :key="d.id" class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[150px_1fr_92px]">
          <span class="text-[13px] font-semibold text-[#333]">{{ d.label }}<span v-if="!d.main" class="text-[12px] font-normal text-[#666] max-sm:ml-1 sm:block">{{ d.domain.label }}</span></span>
          <SkillBar class="max-sm:order-3 max-sm:col-span-2" :current="d.current" :after="d.after" :target="d.target" :label="d.label" />
          <span class="text-right text-[13px] text-[#555]">{{ d.current }} → {{ d.after }} <b class="text-[#1A5C3A]">+{{ d.gain }}</b></span>
        </li>
      </ul>
    </template>
  </section>
</template>
