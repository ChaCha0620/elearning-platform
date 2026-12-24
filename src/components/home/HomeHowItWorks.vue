<script setup>
import { useReveal } from '../../composables/useReveal.js'

const { root, visible } = useReveal()

const steps = [
  {
    num: '01',
    title: '精準測驗',
    desc: '8 題情境題找出你的潛在天賦；已經有方向的人，可以改做智慧診斷，直接找出技能缺口。各約 2 分鐘。',
    icon: 'fa-solid fa-clipboard-check',
    link: { text: '開始測驗', to: { name: 'home', query: { quiz: 1 } } }
  },
  {
    num: '02',
    title: '專屬推薦',
    desc: '每門課都標出適配度，並寫明講師、適合誰、要先會什麼。基礎、進階、實戰自由挑選，組合由你決定。',
    icon: 'fa-solid fa-wand-magic-sparkles',
    link: { text: '看課程怎麼選', to: { name: 'search' } }
  },
  {
    num: '03',
    title: '沉浸學習',
    desc: '自動排進你有空的時段，照自身節奏前進。每上完一章，能力分數、成就徽章與折價券跟著累積。',
    icon: 'fa-solid fa-book-open-reader',
    link: { text: '安排我的課表', to: { name: 'schedule' } }
  }
]
</script>

<template>
  <section id="home-how-it-works" ref="root" class="scroll-mt-20 bg-white px-4 py-16 md:px-8 lg:px-16 lg:py-[120px]">
    <div class="mx-auto max-w-[1312px]">
      <div class="mb-6 flex items-center gap-4 transition-all duration-700 ease-out lg:mb-16" :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'">
        <span class="text-sm font-medium leading-[21px] tracking-[0.14px] text-[#6E6E6E]">運作流程</span>
        <div class="h-px flex-1 bg-[#E4E6EA]"></div>
      </div>

      <div class="mb-10 flex flex-col gap-4 transition-all duration-700 ease-out lg:mb-16 lg:flex-row lg:items-center lg:justify-between"
        :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'" style="transition-delay: 120ms">
        <h2 class="text-[30px] font-black leading-[40px] text-black lg:text-[48px] lg:leading-[60px]">三步驟，<br class="lg:hidden" />找到你的學習藍圖。</h2>
        <p class="text-sm font-medium leading-[21px] tracking-[0.14px] text-[#555] lg:w-[320px] lg:text-right">"學易點"不是另一個課程平台，<br />而是一套專屬於你的學習導航系統。</p>
      </div>

      <ol class="grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-16">
        <li v-for="(step, i) in steps" :key="step.num" class="flex flex-col items-start gap-5 transition-all duration-700 ease-out"
          :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'" :style="{ transitionDelay: 240 + i * 150 + 'ms' }">
          <div class="flex w-full items-start justify-between text-[#6E6E6E]">
            <span class="text-[22px] font-medium leading-8">步驟 {{ step.num }}</span>
            <i :class="step.icon" class="text-[24px]"></i>
          </div>
          <div class="h-px w-full origin-left bg-[#999] transition-transform duration-700 ease-out" :class="visible ? 'scale-x-100' : 'scale-x-0'" :style="{ transitionDelay: 400 + i * 150 + 'ms' }"></div>
          <h3 class="text-[22px] font-bold leading-8 text-black">{{ step.title }}</h3>
          <p class="text-sm font-medium leading-[22px] tracking-[0.14px] text-[#555]">{{ step.desc }}</p>
          <router-link :to="step.link.to" class="group -my-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#3672B5]">{{ step.link.text }}<span class="transition-transform duration-200 group-hover:translate-x-1">→</span></router-link>
        </li>
      </ol>
    </div>
  </section>
</template>
