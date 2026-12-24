<script setup>
import { computed } from 'vue'
import { courses } from '../../data/courses.js'
import { getInstructor } from '../../data/instructors.js'

const props = defineProps({ name: { type: String, required: true } })
const teacher = computed(() => getInstructor(props.name))
const count = computed(() => courses.filter((c) => c.instructor === props.name).length)
const paces = ['慢', '適中', '快']
</script>

<template>
  <section aria-label="講師" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-[22px]">
    <div class="flex items-center gap-3">
      <span class="grid size-12 shrink-0 place-items-center rounded-full text-[18px] font-bold text-white" :style="{ background: teacher.color }" aria-hidden="true">{{ name[0] }}</span>
      <div>
        <h2 class="text-[15px] font-extrabold text-[#111]">{{ name }}<span class="ml-1.5 text-[13px] font-medium text-[#666]">講師</span></h2>
        <p class="text-[13px] text-[#555]">擅長 {{ teacher.focus }}</p>
      </div>
    </div>
    <p class="mt-4 text-[14px] leading-[22px] text-[#333]">{{ teacher.style }}</p>
    <dl class="mt-4 space-y-2.5 border-t border-[#F0F2F5] pt-4 text-[13px]">
      <div class="flex items-center gap-3">
        <dt class="w-8 shrink-0 text-[#666]">節奏</dt>
        <dd class="flex gap-1">
          <span v-for="p in paces" :key="p" class="rounded-md px-2.5 py-1 text-[12px]" :class="p === teacher.pace ? 'bg-[#1B3A5C] font-bold text-white' : 'bg-[#F0F2F5] text-[#6E6E6E]'">{{ p }}</span>
        </dd>
      </div>
      <div class="flex gap-3"><dt class="w-8 shrink-0 text-[#666]">適合</dt><dd class="text-[#333]">{{ teacher.suits }}</dd></div>
    </dl>
    <div class="mt-4 flex items-center justify-between gap-3">
      <router-link :to="{ name: 'search', query: { q: name } }" class="inline-flex min-h-9 items-center text-[13px] font-semibold text-[#3672B5] hover:underline">看{{ name }}的 {{ count }} 門課 →</router-link>
      <span class="text-[12px] text-[#6E6E6E]">示範講師</span>
    </div>
  </section>
</template>
