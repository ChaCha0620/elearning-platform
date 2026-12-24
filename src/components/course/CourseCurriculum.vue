<script setup>
import { computed, ref } from 'vue'
import ModuleAccordion from './ModuleAccordion.vue'

const props = defineProps({
  /* 見 useCourseContent 的 modules */
  units: { type: Array, default: () => [] },
  /* 全部上完之後怎麼驗收，見 useFinalStep 的 finalOf；不需要說明時傳 null */
  final: { type: Object, default: null },
  owned: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'quiz', 'assignment'])

const allOpen = ref(false)
const summary = computed(() => {
  const chapters = props.units.reduce((n, u) => n + u.totalCount, 0)
  const count = (test) => props.units.filter((u) => u.assignment && test(u.assignment.kind)).length
  const homework = count((kind) => kind === '作業')
  const works = count((kind) => kind !== '作業')
  const quizzes = props.units.filter((u) => u.quiz).length
  return [`共 ${props.units.length} 個單元`, `${chapters} 個章節`, quizzes && `${quizzes} 份測驗`, homework && `${homework} 份作業`, works && `${works} 件作品`].filter(Boolean).join(' · ')
})
/* 一開始只展開最需要看的：上課中看目前的單元，還沒買看第一個 */
const firstOpen = (u) => u.status === 'current' || (!props.owned && u.index === 1)
</script>

<template>
  <section aria-labelledby="outline-title" class="flex flex-col gap-4">
    <div class="flex items-center justify-between gap-3">
      <div>
        <h2 id="outline-title" class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">{{ owned ? '課程內容與作業' : '課程大綱' }}</h2>
        <p class="mt-[3px] text-[13px] text-[#666]">{{ summary }}</p>
      </div>
      <button type="button" class="min-h-9 shrink-0 rounded-lg border border-[#E5E7EB] bg-white px-4 text-[13px] font-medium text-[#444] transition-all duration-200 hover:bg-[#F5F6F8] hover:shadow-sm" @click="allOpen = !allOpen">{{ allOpen ? '全部收起' : '全部展開' }}</button>
    </div>
    <div class="flex flex-col gap-3">
      <ModuleAccordion v-for="u in units" :key="u.index" :unit="u" :owned="owned" :open="allOpen || firstOpen(u)" @select="emit('select', $event)" @quiz="emit('quiz', $event)" @assignment="emit('assignment', $event)" />
      <p v-if="final" class="flex items-center gap-[14px] rounded-[14px] border border-dashed border-[#C9D3DE] bg-[#F7F9FB] px-4 py-3.5 md:px-5">
        <span class="grid size-8 shrink-0 place-items-center rounded-full bg-white text-[13px] text-[#1B3A5C]"><i class="fa-solid fa-award"></i></span>
        <span class="min-w-0"><b class="block text-[14px] font-bold text-[#222]">全部上完：{{ final.name }}</b><span class="block text-[12px] text-[#666]">{{ final.hint }}</span></span>
      </p>
    </div>
  </section>
</template>
