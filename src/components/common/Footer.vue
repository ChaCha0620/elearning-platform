<script setup>
import CatMark from './CatMark.vue'

defineProps({ wide: Boolean })

const links = [
  { label: '課程', to: { name: 'search' } },
  { label: '方向測驗', to: { name: 'home', query: { quiz: 1 } } },
  { label: '使用指南', to: { name: 'info', params: { slug: 'guide' } } },
  { label: '關於專案', to: { name: 'info', params: { slug: 'about' } } },
  { label: '使用條款', to: { name: 'info', params: { slug: 'terms' } } },
  { label: '隱私說明', to: { name: 'info', params: { slug: 'privacy' } } }
]
</script>

<template>
  <footer class="no-print border-t border-line bg-white">
    <div :class="wide && '!max-w-[1440px]'" class="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 pb-28 pt-10 md:pb-10">
      <p class="flex items-center gap-2 font-title text-lead font-bold"><CatMark class="h-7 w-auto" />學易點</p>
      <ul class="flex flex-wrap gap-x-6 gap-y-3 text-ui text-ink-2">
        <li v-for="l in links" :key="l.label"><router-link :to="l.to" class="hover:text-ink hover:underline">{{ l.label }}</router-link></li>
        <li><a href="https://github.com/ChaCha0620/elearning-platform" target="_blank" rel="noopener" class="hover:text-ink hover:underline">原始碼</a></li>
      </ul>
      <p class="w-full text-note text-ink-3">作品展示用途，課程與金額皆為示範資料。</p>
    </div>
  </footer>
</template>
