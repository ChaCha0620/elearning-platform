<script setup>
import { computed, ref } from 'vue'
import SkillRadar from '../skill/SkillRadar.vue'
import { getPathDimensions, getPathMastery } from '../../utils/skillAnalysis.js'
import { planRoute } from '../../utils/routePlan.js'

const PATH = 'uiuxDesign'
const stops = planRoute({ career: PATH }).stops.map((s) => s.course)
const done = ref(2)
const dimensions = computed(() => getPathDimensions(PATH, stops.slice(0, done.value).map((c) => ({ id: c.id, progress: 100 }))))
const mastery = computed(() => getPathMastery(dimensions.value))
</script>

<template>
  <div>
    <SkillRadar :dimensions="dimensions" color="#7C3AED" title="UI/UX 設計" />
    <p class="mt-1 text-[13px] text-[#555]">勾選學完的課，實線會往虛線的目標靠近。路徑掌握度 <b class="text-[16px] text-[#111]">{{ mastery }}%</b></p>
    <ol class="mt-3 space-y-1.5">
      <li v-for="(c, i) in stops" :key="c.id">
        <button type="button" :aria-pressed="i < done" @click="done = i < done ? i : i + 1"
          class="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13px] font-semibold transition-colors"
          :class="i < done ? 'bg-[#F1ECFE] text-[#4C1D95]' : 'bg-white text-[#555] ring-1 ring-inset ring-[#E4E6EA] hover:bg-[#F8F9FA]'">
          <span class="grid size-5 shrink-0 place-items-center rounded-full text-[10px]" :class="i < done ? 'bg-[#7C3AED] text-white' : 'border-2 border-[#D1D5DB]'"><i v-if="i < done" class="fa-solid fa-check"></i></span>
          {{ c.title }}
        </button>
      </li>
    </ol>
  </div>
</template>
