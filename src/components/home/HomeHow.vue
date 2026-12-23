<script setup>
/* 三張圖都是靜態示意，實際操作在各自的頁面 */
const week = [[1, 0], [1, 2], [1, 4], [2, 1], [2, 4], [3, 6]]
const isOn = (row, col) => week.some(([r, c]) => r === row && c === col)
const scores = [{ label: 'JavaScript', now: 62, goal: 85 }, { label: '前端框架', now: 38, goal: 80 }, { label: '響應式設計', now: 54, goal: 70 }]
const ranks = [{ label: '前端工程師', value: 92 }, { label: 'UI/UX 設計師', value: 74 }, { label: '產品經理', value: 51 }]
</script>

<template>
  <section class="bg-white">
    <ol class="mx-auto grid max-w-[1440px] gap-x-12 gap-y-14 px-4 py-16 md:grid-cols-3 md:px-10 lg:px-16 lg:py-24">
      <li>
        <div class="grid h-[190px] content-center gap-4 rounded-[20px] bg-[#EEF2F7] px-6" aria-hidden="true">
          <p v-for="r in ranks" :key="r.label" class="text-[13px] font-bold text-[#1B3A5C]">{{ r.label }}
            <span class="mt-1.5 block h-2 rounded-full bg-[#3672B5]" :style="{ width: r.value + '%', opacity: r.value / 92 }"></span></p>
        </div>
        <h2 class="mt-6 text-[22px] font-black text-[#111]">先知道方向</h2>
        <p class="mt-2 text-[15px] leading-[1.8] text-[#555]">從你的背景與喜好，算出六個方向的適合程度，並列出原因。</p>
      </li>
      <li>
        <div class="grid h-[190px] place-content-center rounded-[20px] bg-[#EEF2F7]" aria-hidden="true">
          <div class="grid grid-cols-7 gap-1.5">
            <span v-for="d in '一二三四五六日'" :key="d" class="text-center text-[12px] font-bold text-[#5F6673]">{{ d }}</span>
            <template v-for="row in 3" :key="row"><span v-for="col in 7" :key="col" class="h-8 w-7 rounded-[6px] sm:w-8" :class="isOn(row, col - 1) ? 'bg-[#3672B5]' : 'bg-white'"></span></template>
          </div>
        </div>
        <h2 class="mt-6 text-[22px] font-black text-[#111]">排進有空的時間</h2>
        <p class="mt-2 text-[15px] leading-[1.8] text-[#555]">選好一週裡能上課的時段，課程會自動排進去，落後了也能重排。</p>
      </li>
      <li>
        <div class="grid h-[190px] content-center gap-5 rounded-[20px] bg-[#EEF2F7] px-6" aria-hidden="true">
          <p v-for="s in scores" :key="s.label" class="text-[13px] font-bold text-[#1B3A5C]">{{ s.label }}
            <span class="relative mt-1.5 block h-2 rounded-full bg-white"><span class="absolute inset-y-0 left-0 rounded-full bg-[#3672B5]" :style="{ width: s.now + '%' }"></span><span class="absolute -top-1 h-4 w-1 rounded-full bg-[#F5C842]" :style="{ left: s.goal + '%' }"></span></span></p>
        </div>
        <h2 class="mt-6 text-[22px] font-black text-[#111]">看見還差多少</h2>
        <p class="mt-2 text-[15px] leading-[1.8] text-[#555]">每上完一章，能力分數就會增加，並告訴你下一門該補什麼。</p>
      </li>
    </ol>
  </section>
</template>
