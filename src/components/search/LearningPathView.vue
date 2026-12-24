<script setup>
import { computed } from 'vue'
import CourseList from './CourseList.vue'
import LearningCombo from './LearningCombo.vue'
import ModuleMap from './ModuleMap.vue'
import { useFit } from '../../composables/useFit.js'
import { courses, levels } from '../../data/courses.js'
import { domainStats, getDomain } from '../../data/domains.js'

const props = defineProps({
  /** 課程領域，例：'前端開發 (Front-end)' */
  name: { type: String, required: true },
  level: { type: String, default: '全部' }
})
const emit = defineEmits(['back', 'clear-level'])
const { rank } = useFit()

const domain = computed(() => getDomain(props.name))
const stats = computed(() => domainStats(props.name))
const statItems = computed(() => [
  { icon: '📊', label: `${stats.value.count} 堂課程` },
  { icon: '⏱', label: `約 ${stats.value.hours} 小時` },
  { icon: '👨‍🏫', label: `${stats.value.instructors} 位講師` },
  { icon: '🎖', label: '完課證書' }
])

/* 有選課條件時，每一組裡面最適合的排前面 */
const ranking = computed(() => rank(courses.filter((c) => c.category === props.name)))
const groups = computed(() => levels
  .filter((l) => props.level === '全部' || props.level === l.name)
  .map((l) => ({ ...l, courses: ranking.value.items.filter((i) => i.course.level === l.name).map((i) => i.course) })))
</script>

<template>
  <div class="space-y-5">
    <button type="button" @click="emit('back')"
      class="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-[13px] text-xs font-medium text-[#555] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8F9FA] hover:shadow-sm active:translate-y-0">
      <i class="fa-solid fa-chevron-left text-[12px]"></i>返回課程大廳
    </button>

    <nav aria-label="目前位置" class="flex items-center gap-1.5 text-sm text-[#666]">
      <span>{{ domain.group }}</span><span class="text-[#6E6E6E]" aria-hidden="true">›</span><span class="font-bold text-[#111]">{{ domain.label }}</span>
    </nav>

    <div class="space-y-5">
      <h1 class="whitespace-pre-line text-[26px] font-black leading-[36px] tracking-[-0.64px] text-[#111] md:text-[32px] md:leading-[42px]">{{ domain.title }}</h1>
      <p class="max-w-[600px] text-sm leading-[21px] text-[#555]">{{ domain.desc }}</p>
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
        <span v-for="stat in statItems" :key="stat.label" class="flex items-center gap-1.5 text-sm text-[#555]"><span aria-hidden="true">{{ stat.icon }}</span>{{ stat.label }}</span>
      </div>
    </div>

    <LearningCombo :domain="domain" />
    <ModuleMap :domain="domain" :top-id="ranking.top" />

    <section v-for="group in groups" :key="group.name" class="space-y-4 pt-3">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 class="text-lg font-bold text-[#111]">{{ group.name }}課程</h2>
        <span class="rounded-md px-2 py-0.5 text-xs font-medium" :style="{ color: group.color, background: group.tint }">{{ group.courses.length }} 堂</span>
        <span class="text-[13px] text-[#666]">{{ group.desc }}</span>
      </div>
      <CourseList :courses="group.courses" :top-id="ranking.top" row />
    </section>
    <button v-if="level !== '全部'" type="button" class="btn btn-ghost" @click="emit('clear-level')">顯示其他程度的課程</button>
  </div>
</template>
