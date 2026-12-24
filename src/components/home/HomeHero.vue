<script setup>
import { computed, onMounted, ref } from 'vue'
import { courses, levels } from '../../data/courses.js'
import { domains } from '../../data/domains.js'
import { useProfileStore } from '../../stores/profile.js'

const emit = defineEmits(['open-quiz'])

const profile = useProfileStore()
const heroVisible = ref(false)
onMounted(() => setTimeout(() => { heroVisible.value = true }, 100))

/* 數字直接取自課程資料 */
const stats = [
  { value: courses.length, label: '門可單選的課程' },
  { value: domains.length, label: '個職涯方向' },
  { value: levels.length, label: `級程度：${levels.map((l) => l.name).join('・')}` }
]

const quizText = computed(() =>
  profile.quiz?.done ? '查看測驗結果' : Object.keys(profile.quiz?.answers || {}).length ? '繼續上次的測驗' : '立即開始測驗')

function scrollToHowItWorks() {
  document.getElementById('home-how-it-works')?.scrollIntoView({ behavior: 'smooth' })
}

const shown = (offset) => (heroVisible.value ? 'translate-y-0 opacity-100' : `${offset} opacity-0`)
</script>

<template>
  <section class="overflow-clip bg-[#F8F9FA] px-4 pt-12 md:px-8 lg:px-16 lg:pt-20">
    <div class="mx-auto flex max-w-[1312px] flex-col items-center gap-10 lg:flex-row lg:gap-[67px]">
      <!-- Left content -->
      <div class="flex w-full flex-col items-start gap-7 lg:w-auto lg:shrink-0 lg:gap-10">
        <div class="flex items-center gap-2 rounded-md border border-[#E4E6EA] px-4 py-2 transition-all duration-700 ease-out md:px-[22px] md:py-[10px]" :class="shown('translate-y-6')">
          <span class="size-[6px] rounded-[3px] bg-[#1B3A5C]"></span>
          <span class="text-[16px] font-medium leading-6 text-[#555] md:text-[22px] md:leading-8">資訊 × 設計 × 職涯</span>
        </div>

        <h1 class="text-[42px] font-black leading-[56px] transition-all duration-700 ease-out md:text-[64px] md:leading-[84px]"
          :class="shown('translate-y-8')" style="transition-delay: 120ms">
          <span class="block text-black">找出你下一步</span>
          <span class="block text-[#3672B5]">該學什麼。</span>
        </h1>

        <p class="text-[15px] font-medium leading-[24px] tracking-[0.14px] text-[#555] transition-all duration-700 ease-out"
          :class="shown('translate-y-6')" style="transition-delay: 240ms">
          專為資訊與設計人才打造的進修與轉職導航平台。<br class="max-md:hidden" />透過精準測驗，找到屬於你的學習藍圖。
        </p>

        <div class="flex flex-wrap items-center gap-x-8 gap-y-3 transition-all duration-700 ease-out" :class="shown('translate-y-6')" style="transition-delay: 360ms">
          <button type="button"
            class="min-h-11 rounded-lg bg-[#3672B5] px-[22px] text-sm font-medium tracking-[0.14px] text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2d5f97] hover:shadow-lg active:translate-y-0"
            @click="emit('open-quiz')">{{ quizText }}</button>
          <button type="button" class="min-h-11 text-sm font-medium tracking-[0.14px] text-[#555] transition-colors duration-200 hover:text-[#3672B5]" @click="scrollToHowItWorks">了解運作方式 →</button>
        </div>

        <dl class="flex w-full flex-wrap items-start gap-x-8 gap-y-3 border-t border-[#E4E6EA] pt-6 transition-all duration-700 ease-out" :class="shown('translate-y-6')" style="transition-delay: 480ms">
          <div v-for="stat in stats" :key="stat.label" class="flex flex-col-reverse gap-[2px]">
            <dt class="text-xs leading-[18px] text-[#666]">{{ stat.label }}</dt>
            <dd class="text-[22px] font-extrabold leading-[33px] tracking-[-0.66px] text-black">{{ stat.value }}</dd>
          </div>
        </dl>
      </div>

      <!-- Right image -->
      <div class="flex w-full flex-1 items-center self-stretch transition-all duration-1000 ease-out"
        :class="heroVisible ? 'translate-x-0 scale-100 opacity-100' : 'translate-x-12 scale-[0.96] opacity-0'" style="transition-delay: 200ms">
        <div class="h-full w-full overflow-hidden rounded-xl bg-[#DDE3EA] max-lg:aspect-[3/2]">
          <img src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&h=800&fit=crop&auto=format&q=80" alt=""
            width="1200" height="800" class="h-full w-full object-cover" />
        </div>
      </div>
    </div>
  </section>
</template>
