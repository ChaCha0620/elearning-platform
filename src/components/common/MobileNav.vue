<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

/* 手機的主要導覽；上課、測驗、結帳時收起來，不分散注意力 */
const route = useRoute()
const visible = computed(() => !['coursePlayer', 'courseQuiz', 'checkout', 'certificate', 'courseDetail'].includes(route.name))
const items = [
  { label: '首頁', icon: 'fa-solid fa-house', to: { name: 'home' }, on: () => route.name === 'home' && !route.query.quiz },
  { label: '課程', icon: 'fa-solid fa-book-open', to: { name: 'search' }, on: () => route.name === 'search' },
  { label: '方向測驗', icon: 'fa-solid fa-compass', to: { name: 'home', query: { quiz: 1 } }, on: () => Boolean(route.query.quiz) },
  { label: '學習中心', icon: 'fa-solid fa-chart-line', to: { name: 'overview' }, on: () => Boolean(route.meta.requiresAuth) }
]
</script>

<template>
  <nav v-if="visible" aria-label="主要導覽"
    class="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#D9DDE4] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
    <router-link v-for="i in items" :key="i.label" :to="i.to" :aria-current="i.on() ? 'page' : undefined"
      class="flex h-[60px] flex-col items-center justify-center gap-1 text-[12px] font-semibold"
      :class="i.on() ? 'text-[#3672B5]' : 'text-[#555]'">
      <i :class="i.icon" class="text-[17px]"></i>{{ i.label }}
    </router-link>
  </nav>
</template>
