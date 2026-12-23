<script setup>
import LineBadge from '../common/LineBadge.vue'
import { domains } from '../../data/learningPaths.js'

/* 三張圖都是靜態示意，實際操作在各自的頁面 */
const line = (code) => domains.find((d) => d.code === code)
const ranks = [{ line: line('F'), label: '前端工程師', value: 92 }, { line: line('U'), label: 'UI/UX 設計師', value: 74 }, { line: line('P'), label: '產品經理', value: 51 }]
const week = { '1-0': 'F01', '1-2': 'F02', '1-4': 'F03', '2-1': 'F01', '2-4': 'F03', '3-6': 'F04' }
const scores = [{ label: 'JavaScript', now: 62, goal: 85 }, { label: '前端框架', now: 38, goal: 80 }, { label: '響應式設計', now: 54, goal: 70 }]
</script>

<template>
  <section class="bg-paper">
    <ol class="wrap grid gap-x-14 gap-y-14 py-16 md:grid-cols-3 lg:py-24">
      <li>
        <div class="grid h-[172px] content-center gap-4" aria-hidden="true">
          <p v-for="r in ranks" :key="r.label" class="flex items-center gap-3">
            <LineBadge :line="r.line" :size="36" />
            <span class="flex-1"><b class="text-ui">{{ r.label }}</b><span class="mt-1 block h-2 rounded" :style="{ width: r.value + '%', background: r.line.color }"></span></span>
          </p>
        </div>
        <h2 class="mt-6 text-h2">先知道方向</h2>
        <p class="mt-2 text-ink-2">從你的背景與喜好，算出六個方向的適合程度，並列出原因。</p>
      </li>
      <li>
        <div class="grid h-[172px] grid-cols-7 content-center gap-1.5" aria-hidden="true">
          <span v-for="d in '一二三四五六日'" :key="d" class="text-center text-note text-ink-2">{{ d }}</span>
          <template v-for="row in 3" :key="row"><span v-for="col in 7" :key="col" class="grid h-9 place-items-center rounded-[6px] font-title text-note font-bold text-white" :style="{ background: week[`${row}-${col - 1}`] ? line('F').color : '#fff' }">{{ week[`${row}-${col - 1}`] }}</span></template>
        </div>
        <h2 class="mt-6 text-h2">排進有空的時間</h2>
        <p class="mt-2 text-ink-2">選好一週裡能上課的時段，課程會自動排進去，落後了也能重排。</p>
      </li>
      <li>
        <div class="grid h-[172px] content-center gap-5" aria-hidden="true">
          <p v-for="s in scores" :key="s.label"><b class="text-ui">{{ s.label }}</b>
            <span class="relative mt-1.5 block h-2 rounded bg-white"><span class="absolute inset-y-0 left-0 rounded" :style="{ width: s.now + '%', background: line('F').color }"></span><span class="absolute -top-1.5 size-5 -translate-x-1/2 rounded-full border-4 border-ink bg-sun" :style="{ left: s.goal + '%' }"></span></span></p>
        </div>
        <h2 class="mt-6 text-h2">看見還差多少</h2>
        <p class="mt-2 text-ink-2">每上完一章，能力分數就會增加，並告訴你下一門該補什麼。</p>
      </li>
    </ol>
  </section>
</template>
