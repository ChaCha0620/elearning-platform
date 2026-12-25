<script setup>
import CourseArt from './CourseArt.vue'
import FitRing from './FitRing.vue'
import { rememberCover } from '../../utils/pageTransition.js'

/** 一行就能放下的課程：封面、名稱、一句說明，有條件時附上適配度 */
defineProps({
  course: { type: Object, required: true },
  note: { type: String, default: '' },
  percent: { type: Number, default: null },
  /* 正在看的這一門：不能點 */
  current: { type: Boolean, default: false },
  /* 不是課程頁的時候，另外指定要去哪裡 */
  to: { type: Object, default: null }
})
</script>

<template>
  <component :is="current ? 'div' : 'router-link'" :to="current ? undefined : to || { name: 'courseDetail', params: { id: course.id } }" :aria-current="current ? 'true' : undefined"
    class="group flex items-center gap-3 rounded-[18px] p-1.5 pr-3 transition-[background-color,box-shadow] duration-200" :class="current ? 'bg-brand-soft ring-2 ring-brand' : 'bg-white ring-1 ring-line hover:shadow-md'" @click="!current && !to && rememberCover($event.currentTarget.querySelector('.art'))">
    <CourseArt :course="course" kind="thumb" class="h-[54px] w-[84px] shrink-0 rounded-[13px]" />
    <span class="min-w-0 flex-1">
      <span class="block font-display text-[15px] leading-[1.4] text-ink">{{ course.title }}</span>
      <span v-if="note" class="mt-0.5 block text-[13px] leading-[1.45] text-mute">{{ note }}</span>
    </span>
    <FitRing v-if="percent != null" :percent="percent" :size="40" />
    <slot />
  </component>
</template>
