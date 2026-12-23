<script setup>
import { computed } from 'vue'
import { timePresets } from '../../data/timePresets.js'
import { useLearningStore } from '../../stores/learning.js'

const emit = defineEmits(['preset', 'custom'])
const learning = useLearningStore()
const pending = computed(() => learning.enrolledCourses.filter((c) => c.status !== 'completed'))
</script>

<template>
  <section v-if="pending.length">
    <h2 class="text-h2">你通常什麼時候有空？</h2>
    <p class="mt-1 text-ink-2">選一個最接近的，馬上看到排好的課表，儲存前都能再調整。</p>
    <div class="mt-6 grid gap-3 sm:grid-cols-2">
      <button v-for="p in timePresets" :key="p.key" type="button" class="choice !py-4" @click="emit('preset', p.key)">
        <span class="flex-1"><b class="block font-title text-lead">{{ p.label }}</b><span class="text-ink-2">{{ p.note }}</span></span>
        <i class="fa-solid fa-arrow-right"></i>
      </button>
    </div>
    <button type="button" class="link mt-5" @click="emit('custom')">都不是，我自己選時段</button>
  </section>
  <section v-else class="empty">
    <h2 class="text-h3">{{ learning.enrolledIds.length ? '課程都上完了' : '先選一門課，才能排課表' }}</h2>
    <p class="mt-1 text-ink-2">每門課的第一章都能免費試看。</p>
    <router-link :to="{ name: 'search' }" class="btn mt-6">探索課程</router-link>
  </section>
</template>
