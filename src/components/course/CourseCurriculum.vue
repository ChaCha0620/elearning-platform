<script setup>
import { computed, ref } from 'vue'
import ModuleAccordion from './ModuleAccordion.vue'

const props = defineProps({
  /* 見 useCourseContent 的 modules */
  units: { type: Array, default: () => [] },
  owned: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'assignment'])

const allOpen = ref(false)
const summary = computed(() => {
  const chapters = props.units.reduce((n, u) => n + u.totalCount, 0)
  const count = (test) => props.units.filter((u) => u.assignment && test(u.assignment.kind)).length
  const homework = count((kind) => kind === '作業')
  const works = count((kind) => kind !== '作業')
  return [`共 ${props.units.length} 個單元`, `${chapters} 個章節`, homework && `${homework} 份作業`, works && `${works} 件作品`].filter(Boolean).join(' · ')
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
      <ModuleAccordion v-for="u in units" :key="u.index" :unit="u" :owned="owned" :open="allOpen || firstOpen(u)" @select="emit('select', $event)" @assignment="emit('assignment', $event)" />
    </div>
  </section>
</template>
