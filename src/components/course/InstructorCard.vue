<script setup>
import { computed } from 'vue'
import { getInstructor, instructorPhoto, instructorStats, paces } from '../../data/instructors.js'

const props = defineProps({ name: { type: String, required: true } })
const teacher = computed(() => getInstructor(props.name))
const page = computed(() => ({ name: 'instructor', params: { id: teacher.value.id } }))
const count = computed(() => instructorStats(props.name).courses.length)
</script>

<template>
  <section aria-label="講師" class="overflow-hidden rounded-[24px] bg-white shadow-sm">
    <router-link :to="page" tabindex="-1" aria-hidden="true" class="group relative block h-[216px] overflow-hidden" :style="{ background: `color-mix(in srgb, ${teacher.color} 20%, white)` }">
      <span class="absolute left-1/2 top-9 size-[240px] -translate-x-1/2 rounded-full bg-white/50"></span>
      <img :src="instructorPhoto(name)" alt="" width="640" height="720" loading="lazy" decoding="async" class="absolute left-1/2 top-3 w-[294px] max-w-none -translate-x-1/2 transition-transform duration-500 ease-(--ease-out) group-hover:scale-105" draggable="false" />
      <span class="absolute right-4 top-4 rounded-full bg-white px-3 py-1.5 text-[13px] leading-none text-body">示範講師</span>
    </router-link>
    <div class="p-5 md:p-7 md:pt-5">
      <h2 class="text-[22px] text-ink">{{ name }}</h2>
      <p class="mt-0.5 text-[15px] text-body">擅長 {{ teacher.focus }}</p>
      <p class="mt-4 text-[16px] leading-[1.7] text-ink">{{ teacher.style }}</p>
      <dl class="mt-4 grid gap-3 border-t-2 border-dotted border-line pt-4 text-[15px]">
        <div class="flex items-center gap-3">
          <dt class="w-9 shrink-0 text-mute">節奏</dt>
          <dd class="flex rounded-full bg-sunken p-1"><span v-for="p in paces" :key="p.name" class="rounded-full px-3.5 py-1.5 text-[14px] leading-none" :class="p.name === teacher.pace ? 'bg-white font-semibold text-ink shadow-sm' : 'text-mute'">{{ p.name }}</span></dd>
        </div>
        <div class="flex gap-3"><dt class="w-9 shrink-0 text-mute">適合</dt><dd class="text-ink">{{ teacher.suits }}</dd></div>
      </dl>
      <router-link :to="page" class="dot-link mt-4">認識{{ name }}，看全部 {{ count }} 門課</router-link>
    </div>
  </section>
</template>
