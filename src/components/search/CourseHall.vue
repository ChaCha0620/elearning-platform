<script setup>
import { courses } from '../../data/courses.js'
import { hallCategories, learningPaths, getPathStats } from '../../data/learningPaths.js'

const emit = defineEmits(['select'])

const totals = {
  courses: courses.length,
  hours: courses.reduce((sum, c) => sum + c.hours, 0),
  paths: Object.keys(learningPaths).length
}
</script>

<template>
  <div class="space-y-5">
    <!-- Hall hero -->
    <section class="relative overflow-hidden rounded-2xl border border-[#E4E6EA] bg-white px-5 py-8 md:px-8 md:py-10">
      <div class="space-y-3">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F7] px-3 py-1 text-xs font-medium text-[#3672B5]">
          <i class="fa-solid fa-compass text-[10px]"></i>
          課程大廳
        </span>
        <h1 class="text-[28px] font-black leading-[38px] tracking-[-0.56px] text-[#111]">找到你的學習路徑</h1>
        <p class="max-w-[480px] text-sm leading-[22px] text-[#777]">
          系統化路徑分類，從基礎到實戰循序漸進，找到最適合自己的學習旅程。
        </p>
      </div>
      <!-- Stats row -->
      <div class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
        <div class="flex items-center gap-2">
          <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i class="fa-solid fa-book"></i></span>
          <div>
            <p class="text-lg font-bold leading-none text-[#111]">{{ totals.courses }}</p>
            <p class="text-[11px] text-[#999]">堂課程</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i class="fa-solid fa-clock"></i></span>
          <div>
            <p class="text-lg font-bold leading-none text-[#111]">{{ totals.hours }}</p>
            <p class="text-[11px] text-[#999]">小時內容</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i class="fa-solid fa-road"></i></span>
          <div>
            <p class="text-lg font-bold leading-none text-[#111]">{{ totals.paths }}</p>
            <p class="text-[11px] text-[#999]">條學習路徑</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 學習路徑說明 -->
    <section class="grid gap-4 sm:grid-cols-3">
      <div class="flex items-start gap-3 rounded-xl border border-[#E4E6EA] bg-white p-5">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] text-sm text-[#3672B5]"><i class="fa-solid fa-layer-group"></i></span>
        <div>
          <h3 class="text-[13px] font-bold text-[#111]">系統化路徑</h3>
          <p class="mt-1 text-[12px] leading-[17px] text-[#888]">基礎→進階→實戰三階段循序漸進</p>
        </div>
      </div>
      <div class="flex items-start gap-3 rounded-xl border border-[#E4E6EA] bg-white p-5">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] text-sm text-[#3672B5]"><i class="fa-solid fa-certificate"></i></span>
        <div>
          <h3 class="text-[13px] font-bold text-[#111]">官方認證</h3>
          <p class="mt-1 text-[12px] leading-[17px] text-[#888]">完成路徑可獲得專業認證徽章</p>
        </div>
      </div>
      <div class="flex items-start gap-3 rounded-xl border border-[#E4E6EA] bg-white p-5">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] text-sm text-[#3672B5]"><i class="fa-solid fa-tags"></i></span>
        <div>
          <h3 class="text-[13px] font-bold text-[#111]">組合優惠</h3>
          <p class="mt-1 text-[12px] leading-[17px] text-[#888]">購買完整路徑享特別折扣</p>
        </div>
      </div>
    </section>

    <!-- Domain groups -->
    <div v-for="cat in hallCategories" :key="cat.title" class="space-y-5">
      <!-- Category header card -->
      <div class="flex items-center gap-4 rounded-xl border border-[#E4E6EA] bg-white px-6 py-4">
        <span class="flex size-10 items-center justify-center rounded-xl text-lg" :class="cat.lightBg">
          {{ cat.icon }}
        </span>
        <div class="flex-1">
          <div class="flex items-baseline gap-2">
            <h2 class="text-lg font-bold text-[#111]">{{ cat.title }}</h2>
            <span class="text-xs font-medium text-[#BBB]">{{ cat.en }}</span>
          </div>
          <p class="mt-0.5 text-xs text-[#888]">{{ cat.description }}</p>
        </div>
      </div>

      <!-- Path cards -->
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <button v-for="p in cat.paths" :key="p.label"
          class="group relative flex flex-col rounded-xl border border-[#E4E6EA] bg-white text-left transition-all duration-200 cursor-pointer hover:-translate-y-1 hover:border-transparent hover:shadow-lg"
          @click="emit('select', p.domain)">
          <!-- Color top bar -->
          <div class="h-1 rounded-t-xl" :style="{ background: p.color }"></div>
          <div class="flex flex-1 flex-col gap-4 p-5">
            <!-- Icon + title -->
            <div class="flex items-center gap-3">
              <span class="flex size-10 items-center justify-center rounded-xl text-white" :style="{ background: p.color }">
                <i :class="p.icon" class="text-[14px]"></i>
              </span>
              <h3 class="text-[15px] font-bold text-[#111]">{{ p.label }}</h3>
            </div>
            <!-- Detail -->
            <p v-if="p.detail" class="text-xs leading-[18px] text-[#777]">{{ p.detail }}</p>
            <!-- Stats chips -->
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2 py-1 text-[11px] font-medium text-[#555]">
                <i class="fa-solid fa-book-open text-[9px] text-[#999]"></i>
                {{ getPathStats(p.domain).count }} 堂
              </span>
              <span class="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2 py-1 text-[11px] font-medium text-[#555]">
                <i class="fa-regular fa-clock text-[9px] text-[#999]"></i>
                {{ getPathStats(p.domain).hours }} hr
              </span>
            </div>
            <!-- CTA -->
            <span class="mt-auto inline-flex items-center gap-1 text-xs font-semibold transition-colors group-hover:gap-2" :style="{ color: p.color }">
              查看學習路徑
              <i class="fa-solid fa-arrow-right text-[10px] transition-transform duration-200 group-hover:translate-x-0.5"></i>
            </span>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>
