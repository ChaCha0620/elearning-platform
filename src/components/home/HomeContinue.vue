<script setup>
import { computed } from 'vue'
import CourseCover from '../common/CourseCover.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useLearningStore } from '../../stores/learning.js'

/* 已經在學的人回到首頁，第一件事是接著上課，不必再看一次介紹 */
const learning = useLearningStore()
const { userName } = useAuth()
const course = computed(() => learning.recentCourse)
const next = computed(() => course.value && learning.nextLesson(course.value.id))
</script>

<template>
  <section v-if="course && next" class="mx-auto w-full max-w-[1440px] px-4 pt-6 md:px-10 lg:px-16">
    <div class="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[16px] bg-white p-4 shadow-[0_1px_3px_rgba(13,34,56,.1)]">
      <CourseCover :course-id="course.id" compact class="h-14 w-20 shrink-0 rounded-[10px]" />
      <div class="min-w-0 flex-1 basis-[220px]">
        <p class="text-[13px] text-[#555]">{{ userName }}，歡迎回來。下一章：{{ next.label }} {{ next.title }}</p>
        <p class="truncate text-[16px] font-extrabold text-[#111]">{{ course.title }} <span class="ml-1 text-[13px] font-semibold text-[#3672B5]">{{ course.progress }}%</span></p>
      </div>
      <div class="flex gap-2">
        <router-link :to="{ name: 'coursePlayer', params: { id: course.id }, query: { lesson: next.no } }" class="btn">{{ course.completedChapters ? '繼續上課' : '開始上課' }}</router-link>
        <router-link :to="{ name: 'overview' }" class="btn btn-ghost">學習中心</router-link>
      </div>
    </div>
  </section>
</template>
