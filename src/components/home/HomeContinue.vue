<script setup>
import { computed } from 'vue'
import StationCode from '../common/StationCode.vue'
import PhraseText from '../common/PhraseText.js'
import { useAuth } from '../../composables/useAuth.js'
import { useLearningStore } from '../../stores/learning.js'

/* 已經在學的人回到首頁，第一件事是接著上課，不必再看一次介紹 */
const props = defineProps({ course: { type: Object, required: true } })
const learning = useLearningStore()
const { userName } = useAuth()
const next = computed(() => learning.nextLesson(props.course.id))
</script>

<template>
  <section class="bg-sun">
    <div class="wrap pb-10 pt-12 md:pb-14 md:pt-16">
      <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-lead">{{ userName }}，你上次學到<span class="flex items-center gap-2"><StationCode :course-id="course.id" /><b>{{ course.title }}</b></span></p>
      <h1 class="mt-3 display">{{ next.label }}<br class="md:hidden"> <PhraseText :text="next.title" /></h1>
      <div class="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
        <router-link :to="{ name: 'coursePlayer', params: { id: course.id }, query: { lesson: next.no } }" class="btn btn-lg">{{ course.completedChapters ? '繼續上課' : '開始上課' }}</router-link>
        <router-link :to="{ name: 'overview' }" class="link !decoration-ink/50 text-lead">看我的學習中心</router-link>
      </div>
    </div>
  </section>
</template>
