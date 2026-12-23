<script setup>
import { computed } from 'vue'
import { timePresets } from '../../data/timePresets.js'
import { useLearningStore } from '../../stores/learning.js'

const emit = defineEmits(['preset', 'custom'])
const learning = useLearningStore()
const pending = computed(() => learning.enrolledCourses.filter((c) => c.status !== 'completed'))
</script>

<template>
  <section class="panel !p-6 md:!p-10">
    <template v-if="pending.length">
      <h2 class="text-[22px] font-black tracking-[-0.02em] text-[#111]">你通常什麼時候有空？</h2>
      <p class="mt-2 text-[14px] text-[#555]">選一個最接近的，馬上看到排好的課表，儲存前都能再調整。</p>
      <div class="mt-6 grid gap-3 sm:grid-cols-2">
        <button v-for="p in timePresets" :key="p.key" type="button" @click="emit('preset', p.key)"
          class="group flex items-center gap-4 rounded-[14px] border border-[#D9DDE4] p-4 text-left transition-colors hover:border-[#3672B5] hover:bg-[#F3F8FD]">
          <span class="grid size-11 shrink-0 place-items-center rounded-[12px] bg-[#E8EFF7] text-[17px] text-[#3672B5]"><i :class="p.icon"></i></span>
          <span class="flex-1"><b class="block text-[16px] text-[#111]">{{ p.label }}</b><span class="text-[13px] text-[#555]">{{ p.note }}</span></span>
          <i class="fa-solid fa-chevron-right text-[13px] text-[#5F6673] transition-transform group-hover:translate-x-1"></i>
        </button>
      </div>
      <button type="button" class="mt-5 text-[14px] font-bold text-[#3672B5] hover:underline" @click="emit('custom')">都不是，我自己選時段</button>
    </template>
    <div v-else class="py-8 text-center">
      <h2 class="text-[20px] font-black text-[#111]">{{ learning.enrolledIds.length ? '課程都上完了' : '先選一門課，才能排課表' }}</h2>
      <p class="mt-2 text-[14px] text-[#555]">每門課的第一章都能免費試看。</p>
      <router-link :to="{ name: 'search' }" class="btn mt-5">探索課程</router-link>
    </div>
  </section>
</template>
