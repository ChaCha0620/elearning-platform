<script setup>
import { computed } from 'vue'
import FitRing from '../common/FitRing.vue'
import { useFit } from '../../composables/useFit.js'
import { getDomain } from '../../data/domains.js'
import { getInstructor, instructorPhoto, instructorStats, paces } from '../../data/instructors.js'

/** 講師列表的一張卡：照片、擅長什麼、怎麼教、適合誰，固定在同樣的位置方便比較 */
const props = defineProps({ name: { type: String, required: true } })
const teacher = computed(() => getInstructor(props.name))
const stats = computed(() => instructorStats(props.name))
const fields = computed(() => stats.value.domains.map((d) => getDomain(d)))
const pace = computed(() => paces.find((p) => p.name === teacher.value.pace))

/* 做過選課診斷的人：這位講師最適合你的是哪一門 */
const { hasPrefs, rank } = useFit()
const best = computed(() => (hasPrefs.value ? rank(stats.value.courses).items.find((i) => i.fit?.percent >= 60) : null))
</script>

<template>
  <article class="group relative flex flex-col overflow-hidden rounded-[26px] bg-white shadow-sm transition-[transform,box-shadow] duration-300 ease-(--ease-out) hover:-translate-y-1.5 hover:shadow-lg">
    <div class="relative h-[264px] overflow-hidden" :style="{ background: fields[0].theme.light }">
      <span aria-hidden="true" class="absolute left-1/2 top-10 size-[290px] -translate-x-1/2 rounded-full bg-white/55 transition-transform duration-500 ease-(--ease-out) group-hover:scale-112"></span>
      <img :src="instructorPhoto(name)" alt="" width="640" height="720" loading="lazy" decoding="async" draggable="false"
        class="absolute left-1/2 top-4 w-[300px] max-w-none -translate-x-1/2 transition-transform duration-500 ease-(--ease-out) group-hover:scale-105" />
      <p class="absolute bottom-3 left-3 flex flex-wrap gap-1.5"><span v-for="f in fields" :key="f.key" class="rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold leading-none" :style="{ color: f.theme.ink }">{{ f.label }}</span></p>
    </div>
    <div class="flex flex-1 flex-col p-5 md:p-6">
      <h2 class="text-[23px] leading-[1.3] text-ink"><router-link :to="{ name: 'instructor', params: { id: teacher.id } }" class="after:absolute after:inset-0 after:content-['']">{{ name }}</router-link></h2>
      <p class="mt-0.5 text-[15px] text-body">{{ teacher.focus }}</p>
      <p class="mt-3 text-[16px] leading-[1.7] text-ink">{{ teacher.style }}</p>
      <dl class="mb-4 mt-3.5 grid gap-1.5 text-[15px] leading-[1.5]">
        <div class="flex gap-3"><dt class="shrink-0 text-mute">節奏</dt><dd class="text-ink">{{ pace.label }}</dd></div>
        <div class="flex gap-3"><dt class="shrink-0 text-mute">適合</dt><dd class="text-ink">{{ teacher.suits }}</dd></div>
      </dl>
      <div class="mt-auto flex min-h-[72px] items-center gap-3 border-t-2 border-dotted border-line pt-4">
        <template v-if="best">
          <FitRing :percent="best.fit.percent" :size="48" />
          <p class="min-w-0 flex-1 text-[14px] leading-[1.5] text-mute">最適合你的課<span class="block truncate font-semibold text-ink">{{ best.course.title }}</span></p>
        </template>
        <p v-else class="flex-1 text-[15px] text-body"><b class="font-display text-[22px] font-normal text-ink">{{ stats.courses.length }}</b> 門課・{{ stats.byLevel.map((l) => l.name).join('、') }}</p>
        <span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-[16px] text-brand transition-[transform,background-color,color] duration-300 ease-(--ease-spring) group-hover:translate-x-1 group-hover:bg-brand group-hover:text-white"><AppIcon name="arrow-right" /></span>
      </div>
    </div>
  </article>
</template>
