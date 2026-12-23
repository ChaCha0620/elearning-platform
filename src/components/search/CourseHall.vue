<script setup>
import CourseList from './CourseList.vue'
import LineIndex from './LineIndex.vue'
import { courses } from '../../data/courses.js'
import { popularBeginnerCourses } from '../../utils/popular.js'

const emit = defineEmits(['toggle', 'prereq'])
</script>

<template>
  <div>
    <h1 class="display">六條路線，{{ courses.length }} 門課</h1>
    <p class="mt-2 text-lead text-ink-2">挑一條從第一站開始，或<router-link :to="{ name: 'search', query: { all: 1 } }" class="link text-ink">直接看全部課程</router-link>。</p>
    <LineIndex class="mt-8" />

    <div class="mt-16 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 class="text-h2">各領域最多人學的入門課</h2>
      <router-link :to="{ name: 'search', query: { all: 1, level: '基礎' } }" class="link">全部入門課</router-link>
    </div>
    <CourseList class="mt-6" :courses="popularBeginnerCourses" @toggle="emit('toggle', $event)" @prereq="emit('prereq', $event)" />
  </div>
</template>
