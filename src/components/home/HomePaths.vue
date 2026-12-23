<script setup>
import CourseCover from '../common/CourseCover.vue'
import { courses } from '../../data/courses.js'
import { domains, getPathStats } from '../../data/learningPaths.js'

/* 代表課程：每條路徑學生數最多的一門 */
const top = (domain) => courses.filter((c) => c.category === domain).sort((a, b) => b.students - a.students)[0]
</script>

<template>
  <section class="bg-white">
    <div class="mx-auto max-w-[1440px] px-4 py-16 md:px-10 lg:px-16 lg:py-24">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <h2 class="home-title">六條路線，從基礎走到作品</h2>
        <router-link :to="{ name: 'search', query: { all: 1 } }" class="text-[15px] font-bold text-[#3672B5] hover:underline">看全部 {{ courses.length }} 門課</router-link>
      </div>
      <div class="mt-10 grid grid-cols-2 gap-x-4 gap-y-7 md:gap-x-6 lg:grid-cols-3">
        <router-link v-for="d in domains" :key="d.domain" :to="{ name: 'search', query: { domain: d.domain } }" class="group block">
          <CourseCover :course-id="top(d.domain).id" class="h-[100px] rounded-[16px] md:h-[150px] transition-transform duration-300 group-hover:-translate-y-1" />
          <h3 class="mt-3 flex flex-wrap items-baseline justify-between gap-x-2 text-[17px] md:text-[19px] font-extrabold tracking-[-.02em] text-[#111] group-hover:text-[#3672B5]">
            {{ d.label }}<span class="text-[13px] font-medium tracking-normal text-[#5F6673]">{{ getPathStats(d.domain).count }} 門・{{ getPathStats(d.domain).hours }} 小時</span>
          </h3>
          <p class="mt-1.5 hidden text-[14px] md:block leading-6 text-[#555]">{{ d.detail.replaceAll(' → ', '、') }}</p>
        </router-link>
      </div>
    </div>
  </section>
</template>
