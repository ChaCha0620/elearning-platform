<script setup>
import CourseList from './CourseList.vue'
import { courses } from '../../data/courses.js'
import { popularBeginnerCourses } from '../../utils/popular.js'
import { hallCategories, getPathStats } from '../../data/learningPaths.js'

const emit = defineEmits(['toggle', 'prereq'])

</script>

<template>
  <div class="space-y-12">
    <header>
      <h1 class="page-title">探索課程</h1>
      <p class="page-desc">挑一條路線從頭學，或直接看<router-link :to="{ name: 'search', query: { all: 1 } }" class="font-semibold text-[#3672B5] hover:underline">全部 {{ courses.length }} 門課</router-link>。還沒有方向的話，先做<router-link :to="{ name: 'home', query: { quiz: 1 } }" class="font-semibold text-[#3672B5] hover:underline">方向測驗</router-link>。</p>

      <div v-for="cat in hallCategories" :key="cat.title" class="mt-7">
        <h2 class="text-[15px] font-bold text-[#111]">{{ cat.title }}</h2>
        <div class="mt-3 grid gap-4 md:grid-cols-3">
          <router-link v-for="p in cat.paths" :key="p.label" :to="{ name: 'search', query: { domain: p.domain } }"
            class="group rounded-[14px] border border-[#E4E6EA] bg-white p-5 transition-all duration-200 hover:border-transparent hover:shadow-lg">
            <span class="flex items-center gap-3">
              <span class="grid size-10 place-items-center rounded-[10px] text-[15px] text-white" :style="{ background: p.color }"><i :class="p.icon"></i></span>
              <span>
                <span class="block text-[16px] font-extrabold text-[#111] group-hover:text-[#3672B5]">{{ p.label }}</span>
                <span class="block text-[12px] text-[#5F6673]">{{ getPathStats(p.domain).count }} 門・{{ getPathStats(p.domain).hours }} 小時</span>
              </span>
            </span>
            <span class="mt-3 block text-[13px] leading-[21px] text-[#555]">{{ p.detail }}</span>
          </router-link>
        </div>
      </div>
    </header>

    <section>
      <div class="mb-4 flex items-end justify-between gap-4">
        <h2 class="text-[20px] font-black tracking-[-0.02em] text-[#111]">各領域最多人學的入門課</h2>
        <router-link :to="{ name: 'search', query: { all: 1, level: '基礎' } }" class="shrink-0 text-[13px] font-semibold text-[#3672B5] hover:underline">全部入門課</router-link>
      </div>
      <CourseList :courses="popularBeginnerCourses" @toggle="emit('toggle', $event)" @prereq="emit('prereq', $event)" />
    </section>
  </div>
</template>
