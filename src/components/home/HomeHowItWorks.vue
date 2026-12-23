<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const visible = ref(false)
let observer = null
onMounted(() => {
  const el = document.getElementById('home-how-it-works')
  if (!el) return
  observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { visible.value = true; observer.disconnect() }
  }, { threshold: 0.15 })
  observer.observe(el)
})
onUnmounted(() => { if (observer) observer.disconnect() })

const steps = [
  {
    num: '01',
    title: '方向測驗',
    desc: '8 題情境題，約 2 分鐘。依你的背景、擅長的能力、興趣與性向，算出六個職涯方向的適合程度。',
    icon: 'clipboard-check'
  },
  {
    num: '02',
    title: '專屬推薦',
    desc: '列出最適合的三個方向與推薦原因，再帶你看對應的學習路徑：先學什麼、後學什麼，要花多少時間。',
    icon: 'wand-magic-sparkles'
  },
  {
    num: '03',
    title: '持續學習',
    desc: '自動排進你有空的時段，邊看邊記筆記。完成章節會累積能力分數與成就，上完課可以考測驗、領證書。',
    icon: 'book-open-reader'
  }
]
</script>

<template>
  <section id="home-how-it-works" class="bg-white px-4 py-16 md:px-8 lg:px-16 lg:py-[120px]">
    <div class="mx-auto max-w-[1312px]">
      <!-- Section label -->
      <div class="mb-16 flex items-center gap-4 transition-all duration-700 ease-out"
        :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'">
        <span class="text-sm font-medium leading-[21px] tracking-[0.14px] text-[#999]">運作流程</span>
        <div class="h-px flex-1 bg-[#E4E6EA]"></div>
      </div>

      <!-- Heading row -->
      <div class="mb-10 flex flex-col gap-4 lg:mb-16 lg:flex-row lg:items-center lg:justify-between transition-all duration-700 ease-out"
        :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'"
        :style="{ transitionDelay: '120ms' }">
        <h2 class="text-[30px] font-black leading-[40px] lg:text-[48px] lg:leading-[60px] text-black">三步驟，找到你的學習藍圖。</h2>
        <p class="lg:w-[320px] lg:text-right text-sm font-medium leading-[21px] tracking-[0.14px] text-[#555]">
          "學易點"不是另一個課程平台，<br />而是一套專屬於你的學習導航系統。
        </p>
      </div>

      <!-- Step cards -->
      <div class="grid gap-10 md:grid-cols-3 md:gap-8">
        <div v-for="(step, si) in steps" :key="step.num"
          class="flex flex-col items-start gap-5 transition-all duration-700 ease-out"
          :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'"
          :style="{ transitionDelay: (240 + si * 150) + 'ms' }">
          <!-- Step number + icon -->
          <div class="flex w-full items-start justify-between">
            <span class="text-[22px] font-medium leading-8 text-[#999]">步驟 {{ step.num }}</span>
            <!-- Icons -->
            <i v-if="step.icon === 'clipboard-check'" class="fa-solid fa-clipboard-check text-[24px] text-[#999]"></i>
            <i v-else-if="step.icon === 'wand-magic-sparkles'"
              class="fa-solid fa-wand-magic-sparkles text-[24px] text-[#999]"></i>
            <i v-else class="fa-solid fa-book-open-reader text-[24px] text-[#999]"></i>
          </div>

          <!-- Divider -->
          <div class="h-px w-full bg-[#999] transition-all duration-700 ease-out"
            :class="visible ? 'scale-x-100' : 'scale-x-0'"
            :style="{ transformOrigin: 'left', transitionDelay: (400 + si * 150) + 'ms' }"></div>

          <!-- Title -->
          <h3 class="text-[22px] font-bold leading-8 text-black">{{ step.title }}</h3>

          <!-- Description -->
          <p class="text-sm font-medium leading-[21px] tracking-[0.14px] text-[#555]">
            {{ step.desc }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
