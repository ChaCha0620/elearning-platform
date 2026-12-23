<script setup>
import { computed } from 'vue'
import CourseCover from '../common/CourseCover.vue'
import { useAuth } from '../../composables/useAuth.js'
import { useLearningStore } from '../../stores/learning.js'

/* 已經在學的人回到首頁，第一件事是接著上課，不必再看一次介紹 */
const props = defineProps({ course: { type: Object, required: true } })
const learning = useLearningStore()
const { userName } = useAuth()
const next = computed(() => learning.nextLesson(props.course.id))
</script>

<template>
  <section class="mx-auto w-full max-w-[1440px] px-4 pb-6 pt-8 md:px-10 lg:px-16 lg:pt-12">
    <h1 class="text-[clamp(26px,3vw,38px)] font-black tracking-[-0.02em] text-[#111]">{{ userName }}，歡迎回來</h1>
    <div class="mt-6 grid overflow-hidden rounded-[24px] bg-[#0D2238] text-white md:grid-cols-[minmax(0,320px)_1fr]">
      <CourseCover :course-id="course.id" class="h-[120px] md:h-full" />
      <div class="p-6 md:p-9">
        <p class="text-[14px] text-white/75">{{ course.title }}・已完成 {{ course.progress }}%</p>
        <h2 class="mt-1 text-[clamp(20px,2.2vw,28px)] font-black leading-[1.4]">{{ next.label }} {{ next.title }}</h2>
        <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <router-link :to="{ name: 'coursePlayer', params: { id: course.id }, query: { lesson: next.no } }" class="btn !px-7 !py-3.5 !text-[15px]">{{ course.completedChapters ? '繼續上課' : '開始上課' }}</router-link>
          <router-link :to="{ name: 'overview' }" class="text-[14px] font-bold underline underline-offset-4">看我的學習中心</router-link>
        </div>
      </div>
    </div>
  </section>
</template>
