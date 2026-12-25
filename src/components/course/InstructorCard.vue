<script setup>
import { computed } from 'vue'
import { courses } from '../../data/courses.js'
import { getInstructor, instructors } from '../../data/instructors.js'

const props = defineProps({ name: { type: String, required: true } })
const teacher = computed(() => getInstructor(props.name))
const count = computed(() => courses.filter((c) => c.instructor === props.name).length)
const portrait = computed(() => `${import.meta.env.BASE_URL}art/t${Object.keys(instructors).indexOf(props.name) + 1}.webp`)
const paces = ['慢', '適中', '快']
</script>

<template>
  <section aria-label="講師" class="overflow-hidden rounded-[24px] bg-white shadow-sm">
    <div class="relative flex h-[190px] items-end justify-center overflow-hidden" :style="{ background: `color-mix(in srgb, ${teacher.color} 20%, white)` }">
      <span aria-hidden="true" class="absolute left-1/2 top-9 size-[230px] -translate-x-1/2 rounded-full bg-white/50"></span>
      <img :src="portrait" alt="" width="320" height="320" loading="lazy" decoding="async" class="relative size-[196px] object-contain" draggable="false" />
      <span class="absolute right-4 top-4 rounded-full bg-white px-3 py-1.5 text-[13px] leading-none text-body">示範講師</span>
    </div>
    <div class="p-5 md:p-7 md:pt-5">
      <h2 class="text-[22px] text-ink">{{ name }}</h2>
      <p class="mt-0.5 text-[15px] text-body">擅長 {{ teacher.focus }}</p>
      <p class="mt-4 text-[16px] leading-[1.7] text-ink">{{ teacher.style }}</p>
      <dl class="mt-4 grid gap-3 border-t-2 border-dotted border-line pt-4 text-[15px]">
        <div class="flex items-center gap-3">
          <dt class="w-9 shrink-0 text-mute">節奏</dt>
          <dd class="flex rounded-full bg-sunken p-1"><span v-for="p in paces" :key="p" class="rounded-full px-3.5 py-1.5 text-[14px] leading-none" :class="p === teacher.pace ? 'bg-white font-semibold text-ink shadow-sm' : 'text-mute'">{{ p }}</span></dd>
        </div>
        <div class="flex gap-3"><dt class="w-9 shrink-0 text-mute">適合</dt><dd class="text-ink">{{ teacher.suits }}</dd></div>
      </dl>
      <router-link :to="{ name: 'search', query: { q: name } }" class="dot-link mt-4">看{{ name }}的 {{ count }} 門課</router-link>
    </div>
  </section>
</template>
