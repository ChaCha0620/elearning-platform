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
  <section aria-labelledby="outcome-title" class="panel">
    <h2 id="outcome-title" class="text-[24px] text-ink">學完你能做到</h2>
    <ol class="mt-5 grid gap-3 md:grid-cols-3">
      <li v-for="(o, i) in course.outcomes" :key="o" class="rounded-[22px] p-5" :style="{ background: domain.theme.soft }">
        <span class="grid size-9 place-items-center rounded-full font-display text-[16px] text-white" :style="{ background: domain.color }">{{ i + 1 }}</span>
        <p class="mt-3.5 font-display text-[16px] leading-[1.6] text-ink">{{ o }}</p>
      </li>
    </ol>
    <p class="mt-3 flex items-center gap-4 rounded-[22px] px-5 py-4 text-[16px] leading-[1.6] text-ink" :style="{ background: domain.theme.light }">
      <AppIcon name="trophy-duotone" class="text-[30px]" :style="{ color: domain.theme.ink }" /><span><span class="block text-[14px] text-body">會留下的作品</span><b class="font-display font-normal">{{ course.work }}</b></span>
    </p>

    <template v-if="gains.length">
      <div class="mt-9 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 class="text-[24px] text-ink">能力會增加多少</h2>
        <p class="flex items-center gap-4 text-[14px] text-body">
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-5 rounded-full bg-brand"></span>目前</span>
          <span class="flex items-center gap-1.5"><span class="h-2.5 w-5 rounded-full" style="background: repeating-linear-gradient(135deg, #3672B5 0 3px, #3672B555 3px 6px)"></span>上完後</span>
          <span class="flex items-center gap-1.5"><span class="h-4 w-1 rounded-full bg-ink"></span>目標</span>
        </p>
      </div>
      <ul class="mt-5 grid gap-4">
        <li v-for="d in gains" :key="d.id" class="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 sm:grid-cols-[170px_1fr_120px]">
          <span class="text-[15px] font-semibold text-ink">{{ d.label }}<span v-if="!d.main" class="text-[13px] font-normal text-mute max-sm:ml-1 sm:block">{{ d.domain.label }}</span></span>
          <SkillBar class="max-sm:order-3 max-sm:col-span-2" :current="d.current" :after="d.after" :target="d.target" :label="d.label" />
          <span class="text-right text-[15px] text-body">{{ d.current }} → {{ d.after }}<b class="ml-2 rounded-full bg-ok-soft px-2 py-1 font-display text-[14px] font-normal text-ok">+{{ d.gain }}</b></span>
        </li>
      </ul>
    </template>
  </section>
</template>
