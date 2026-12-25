<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useOnboarding } from '../../composables/useOnboarding.js'
import { useReveal } from '../../composables/useReveal.js'
import { useProfileStore } from '../../stores/profile.js'
import { quizCta } from '../../utils/careerQuiz.js'

const emit = defineEmits(['open-quiz'])
const router = useRouter()
const profile = useProfileStore()
const { startTour } = useOnboarding()
const { root, visible } = useReveal()

const cards = computed(() => [
  {
    id: 'course', tag: '精準推課', title: '找到你最需要的課', color: '#3672B5', edge: '#28598F', background: 'linear-gradient(160deg, #DDEBFC, #C3DBF8)',
    desc: '依據你的程度與技能缺口，算出每門課的適配度。不再盲目選課，每一堂都精準補強你的能力。',
    link: '開始精準推薦', go: () => { startTour(); router.push({ name: 'search', query: { focus: '1' } }) }
  },
  {
    id: 'career', tag: '斜槓探索 / 轉職', title: '探索斜槓潛力', color: '#7C3AED', edge: '#5320AC', background: 'linear-gradient(160deg, #ECE3FF, #D8C8FD)',
    desc: '專為想轉職或尋找隱藏天賦的新手打造。透過天賦探索問卷，發現你從未想過的職涯可能性。',
    link: quizCta(profile.quiz, '開始天賦探索'), go: () => emit('open-quiz')
  }
])
const art = `${import.meta.env.BASE_URL}art/`
</script>

<template>
  <section id="home-features" ref="root" class="px-4 pb-24 pt-24 md:px-8 lg:px-12 lg:pb-36 lg:pt-36">
    <div class="mx-auto max-w-[1280px]">
      <h2 class="text-[34px] font-black leading-[1.3] text-ink transition-all duration-700 ease-(--ease-out) md:text-[52px] lg:text-center" :class="!visible && 'translate-y-8 opacity-0'">選擇你的學習路徑</h2>
      <div class="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-2 lg:gap-7">
        <button v-for="(c, i) in cards" :key="c.id" type="button" class="group relative flex flex-col items-start overflow-hidden rounded-[32px] p-7 text-left transition-[transform,opacity,box-shadow] duration-700 ease-(--ease-out) hover:shadow-xl lg:min-h-[600px] lg:rounded-[40px] lg:p-11"
          :class="!visible && 'translate-y-12 opacity-0'" :style="{ background: c.background, transitionDelay: visible ? '0ms' : `${i * 120}ms` }" @click="c.go">
          <span class="font-display text-[16px]" :style="{ color: c.edge }">{{ c.tag }}</span>
          <span class="mt-2 font-display text-[30px] leading-[1.3] text-ink lg:text-[40px]">{{ c.title }}</span>
          <span class="mt-3 max-w-[440px] text-[16px] leading-[1.75] text-body lg:text-[17px]">{{ c.desc }}</span>
          <span class="relative mx-auto -mb-4 mt-2 block w-full max-w-[420px] transition-transform duration-700 ease-(--ease-out) group-hover:-translate-y-2 group-hover:scale-[1.05] lg:-mb-10">
            <span class="absolute left-1/2 top-[54%] aspect-square w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/45 transition-transform duration-700 ease-(--ease-out) group-hover:scale-110"></span>
            <img :src="`${art}p-${c.id}.webp`" alt="" width="900" height="900" loading="lazy" class="relative aspect-square w-full" />
          </span>
          <span class="btn btn-lg relative mt-auto max-lg:w-full" :style="{ '--face': c.color, '--edge': c.edge }">{{ c.link }}<AppIcon name="arrow-right" class="transition-transform duration-300 group-hover:translate-x-1" /></span>
        </button>
      </div>
    </div>
  </section>
</template>
