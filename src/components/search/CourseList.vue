<script setup>
import CourseCard from './CourseCard.vue'

defineProps({
  courses: { type: Array, default: () => [] },
  /* 最推薦的課程 id */
  topId: { type: Number, default: null }
})
</script>

<template>
  <section class="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
    <CourseCard v-for="course in courses" :key="course.id" :course="course" :is-top="course.id === topId" />
  </section>
</template>
