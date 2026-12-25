<script setup>
import CourseCard from './CourseCard.vue'

defineProps({
  courses: { type: Array, default: () => [] },
  /* 最推薦的課程 id */
  topId: { type: Number, default: null },
  /* 手機改成一列左右滑動，用在一頁有好幾組課程的時候 */
  row: { type: Boolean, default: false }
})
</script>

<template>
  <section class="grid gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-6"
    :class="row && 'max-md:-mx-4 max-md:snap-x max-md:scroll-px-4 max-md:auto-cols-[84%] max-md:grid-flow-col max-md:gap-3 max-md:overflow-x-auto max-md:px-4 max-md:pb-3 max-md:pt-1 max-md:[scrollbar-width:none]'">
    <CourseCard v-for="course in courses" :key="course.id" :course="course" :is-top="course.id === topId" class="snap-start" />
  </section>
</template>
