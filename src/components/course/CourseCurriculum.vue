<script setup>
import { computed, ref } from 'vue'
import ModuleAccordion from './ModuleAccordion.vue'
import { lessonSteps } from '../../data/curriculum.js'

const props = defineProps({
  /* 見 useCourseContent 的 modules */
  units: { type: Array, default: () => [] },
  /* 全部上完之後怎麼驗收，見 useFinalStep 的 finalOf；不需要說明時傳 null */
  final: { type: Object, default: null },
  owned: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'quiz', 'assignment'])

const allOpen = ref(false)
const colors = ['#8EB4E3', '#3672B5', '#F7B733']
const steps = lessonSteps.map((s, i) => ({ ...s, color: colors[i] }))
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
  <section aria-labelledby="outline-title" class="panel">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="outline-title" class="text-[24px] text-ink">{{ owned ? '課程內容與作業' : '課程大綱' }}</h2>
        <p class="mt-1 text-[15px] text-body">{{ summary }}</p>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" @click="allOpen = !allOpen">{{ allOpen ? '全部收起' : '全部展開' }}</button>
    </div>

    <!-- 每一章的上法都一樣 -->
    <div v-if="!owned" class="mt-5 rounded-[20px] bg-page p-4 md:p-5">
      <p class="text-[15px] text-body">每一章都分成三段，時間不夠可以只上一段</p>
      <ol class="mt-3 flex gap-1.5">
        <li v-for="s in steps" :key="s.key" class="min-w-0" :style="{ flex: `${s.share} 1 0` }">
          <span class="block h-2.5 rounded-full" :style="{ background: s.color }"></span>
          <span class="mt-2 block font-display text-[15px] text-ink">{{ s.key }}</span>
          <span class="block text-[13px] leading-[1.4] text-mute">{{ s.desc }}</span>
        </li>
      </ol>
    </div>

    <div class="mt-5 grid gap-3">
      <ModuleAccordion v-for="u in units" :key="u.index" :unit="u" :owned="owned" :open="allOpen || firstOpen(u)" @select="emit('select', $event)" @quiz="emit('quiz', $event)" @assignment="emit('assignment', $event)" />
      <p v-if="final" class="flex items-center gap-4 rounded-[20px] bg-warn-soft px-5 py-4">
        <AppIcon name="medal-duotone" class="text-[34px] text-warn" />
        <span class="min-w-0"><b class="block font-display text-[16px] font-normal text-ink">全部上完：{{ final.name }}</b><span class="mt-0.5 block text-[14px] text-body">{{ final.hint }}</span></span>
      </p>
    </div>
  </section>
</template>
