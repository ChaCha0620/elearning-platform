<script setup>
import { useRouter } from 'vue-router'
import { useOnboarding } from '../../composables/useOnboarding.js'
import { useReveal } from '../../composables/useReveal.js'

const emit = defineEmits(['open-quiz'])
const router = useRouter()
const { startTour } = useOnboarding()
const { root, visible } = useReveal()

const cards = [
  {
    id: 'strengthen',
    tag: '精準推課',
    title: '找到你最需要的課',
    desc: '依據你的程度與技能缺口，算出每門課的適配度。不再盲目選課，每一堂都精準補強你的能力。',
    link: '開始精準推薦',
    dark: false
  },
  {
    id: 'explore',
    tag: '斜槓探索 / 轉職',
    title: '探索斜槓潛力',
    desc: '專為想轉職或尋找隱藏天賦的新手打造。透過天賦探索問卷，發現你從未想過的職涯可能性。',
    link: '開始天賦探索',
    dark: true
  }
]

function start(id) {
  if (id === 'explore') return emit('open-quiz')
  startTour()
  router.push({ name: 'search', query: { focus: '1' } })
}
</script>

<template>
  <section id="home-features" ref="root" class="bg-[#F8F9FA] px-4 py-16 md:px-8 lg:px-16 lg:py-[120px]">
    <div class="mx-auto max-w-[1312px]">
      <div class="mb-6 flex items-center gap-4 transition-all duration-700 ease-out lg:mb-[52px]" :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'">
        <span class="text-sm font-medium leading-[21px] tracking-[0.14px] text-[#6E6E6E]">從這裡出發</span>
        <div class="h-px flex-1 bg-[#E4E6EA]"></div>
      </div>

      <h2 class="mb-8 text-[30px] font-black leading-[40px] text-[#111] transition-all duration-700 ease-out lg:mb-[52px] lg:text-[48px] lg:leading-[60px]"
        :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'" style="transition-delay: 120ms">選擇你的學習路徑</h2>

      <div class="grid gap-6 md:grid-cols-2">
        <div v-for="(card, i) in cards" :key="card.id" class="transition-all duration-700 ease-out"
          :class="visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'" :style="{ transitionDelay: 240 + i * 150 + 'ms' }">
          <div class="group relative flex h-full flex-col items-start rounded-xl px-6 py-9 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl lg:min-h-[320px] lg:px-[45px] lg:py-[49px]"
            :class="card.dark ? 'bg-[#3672B5] text-white hover:bg-[#2d5f97]' : 'border border-[#E4E6EA] bg-white'">
            <p class="text-sm font-medium leading-[21px] tracking-[0.14px]" :class="card.dark ? 'text-white' : 'text-[#6E6E6E]'">{{ card.tag }}</p>
            <h3 class="mt-[18px] text-[28px] font-extrabold leading-[34.5px] tracking-[-0.9px] md:text-[30px]" :class="card.dark ? 'text-white' : 'text-black'">{{ card.title }}</h3>
            <p class="mt-[18px] max-w-[340px] text-sm font-medium leading-[22px] tracking-[0.14px]" :class="card.dark ? 'text-white' : 'text-[#555]'">{{ card.desc }}</p>
            <!-- 整張卡片都能點 -->
            <button type="button" class="mt-6 flex items-center gap-2 text-sm font-semibold leading-[21px] tracking-[0.14px] after:absolute after:inset-0 after:rounded-xl after:content-['']"
              :class="card.dark ? 'text-white' : 'text-[#3672B5]'" @click="start(card.id)">
              {{ card.link }}<span class="text-lg transition-transform duration-200 group-hover:translate-x-1">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
