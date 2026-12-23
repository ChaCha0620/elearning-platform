<script setup>
import { computed, ref } from 'vue'
import { careerOptions } from '../../utils/careerQuiz.js'
import { planRoute, routeLevels } from '../../utils/routePlan.js'

const career = ref('frontendDev')
const level = ref(0)
const hoursPerWeek = ref(5)

const route = computed(() => planRoute({ career: career.value, level: level.value, hoursPerWeek: hoursPerWeek.value }))
const target = computed(() => careerOptions.find((c) => c.key === career.value))
const arrive = computed(() => {
  const d = route.value.arriveAt
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`
})
const weekText = ({ fromWeek, toWeek }) => (fromWeek === toWeek ? `第 ${fromWeek} 週` : `第 ${fromWeek}–${toWeek} 週`)
</script>

<template>
  <section aria-label="學習路線試算" class="overflow-hidden rounded-[24px] bg-[#0D2238] text-white shadow-[0_30px_70px_-20px_rgba(13,34,56,.55)]">
    <div class="space-y-5 px-5 pb-5 pt-6 md:px-7">
      <div>
        <h2 class="text-[13px] font-semibold text-[#A9C3DE]">我想成為</h2>
        <div class="mt-2 grid grid-cols-3 gap-2">
          <button v-for="c in careerOptions" :key="c.key" type="button" :aria-pressed="career === c.key"
            class="rounded-[10px] px-1 py-2 text-[13px] font-semibold transition-colors duration-150"
            :class="career === c.key ? 'bg-white text-[#0D2238]' : 'bg-white/10 text-white/85 hover:bg-white/20'" @click="career = c.key">
            {{ c.title }}
          </button>
        </div>
      </div>

      <div class="grid gap-5 sm:grid-cols-[1.35fr_1fr]">
        <div>
          <h2 class="text-[13px] font-semibold text-[#A9C3DE]">目前程度</h2>
          <div class="mt-2 flex rounded-[10px] bg-white/10 p-1">
            <button v-for="l in routeLevels" :key="l.value" type="button" :aria-pressed="level === l.value"
              class="flex-1 whitespace-nowrap rounded-[7px] px-1.5 py-1.5 text-[12px] font-semibold transition-colors duration-150"
              :class="level === l.value ? 'bg-white text-[#0D2238]' : 'text-white/80 hover:text-white'" @click="level = l.value">{{ l.label }}</button>
          </div>
        </div>
        <label class="block">
          <span class="flex justify-between text-[13px] font-semibold text-[#A9C3DE]">每週投入<b class="text-white">{{ hoursPerWeek }} 小時</b></span>
          <input v-model.number="hoursPerWeek" type="range" min="2" max="20" aria-label="每週投入時數" class="mt-4 w-full accent-[#F5C842]" />
        </label>
      </div>
    </div>

    <!-- 路線：每一站是一門課 -->
    <div class="bg-white px-5 pb-6 pt-5 text-[#111] md:px-7">
      <p class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1" aria-live="polite">
        <span class="text-[13px] text-[#555]">{{ route.stops.length }} 門課・共 {{ route.hours }} 小時</span>
        <span class="text-[13px] text-[#555]">預計 <b class="text-[16px] font-black text-[#111]">{{ arrive }}</b> 完成</span>
      </p>
      <ol class="relative mt-4 min-h-[188px]">
        <TransitionGroup name="stop">
          <li v-for="(s, i) in route.stops" :key="s.course.id" class="group relative flex items-start gap-3.5 pb-3.5 last:pb-0"
            :style="{ transitionDelay: i * 45 + 'ms' }">
            <span v-if="i < route.stops.length - 1" class="absolute bottom-0 left-[9px] top-5 w-[3px] bg-[#3672B5]"></span>
            <span class="relative mt-0.5 grid size-[21px] shrink-0 place-items-center rounded-full border-[4px]"
              :class="i === route.stops.length - 1 ? 'border-[#F5C842] bg-[#0D2238]' : 'border-[#3672B5] bg-white'"></span>
            <router-link :to="{ name: 'courseDetail', params: { id: s.course.id } }"
              class="flex min-w-0 flex-1 items-baseline justify-between gap-3 text-[14px] font-bold hover:text-[#3672B5]">
              <span class="truncate">{{ s.course.title }}</span>
              <span class="shrink-0 text-[12px] font-medium text-[#5F6673]">{{ weekText(s) }}</span>
            </router-link>
          </li>
        </TransitionGroup>
      </ol>
      <router-link :to="{ name: 'search', query: { domain: target.domain } }" class="btn mt-5 w-full !py-3 !text-[14px]">
        查看{{ target.title }}的完整路徑
      </router-link>
    </div>
  </section>
</template>

<style scoped>
.stop-enter-active { transition: opacity .3s ease, transform .3s cubic-bezier(.2, .8, .3, 1); }
.stop-enter-from { opacity: 0; transform: translateX(-10px); }
.stop-leave-active { display: none; }
</style>
