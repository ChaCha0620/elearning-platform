<script setup>
import { computed } from 'vue'
import CourseList from './CourseList.vue'
import { courses } from '../../data/courses.js'
import { learningPaths, getPathStats, pathPrice } from '../../data/learningPaths.js'
import { useCart } from '../../composables/useCart.js'

const props = defineProps({
  /** 課程領域，例：'前端開發 (Front-end)' */
  domain: { type: String, required: true }
})

const emit = defineEmits(['back', 'toggle', 'prereq'])
const { addToCart, isInCart, isOwned } = useCart()

const path = computed(() => learningPaths[props.domain])
const stats = computed(() => getPathStats(props.domain))
const statItems = computed(() => [
  { icon: '📊', label: `${stats.value.count} 堂課程` },
  { icon: '⏱', label: `約 ${stats.value.hours} 小時` },
  { icon: '👨‍🏫', label: `${stats.value.instructors} 位講師` },
  { icon: '🎖', label: '官方認證' }
])

const pathCourses = computed(() => courses.filter((c) => c.category === props.domain))
const moduleGroups = computed(() =>
  ['基礎', '進階', '實戰']
    .map((name) => ({ name, courses: pathCourses.value.filter((c) => c.module === name) }))
    .filter((g) => g.courses.length)
)

const remaining = computed(() => pathCourses.value.filter((c) => !isOwned(c.id) && !isInCart(c.id)))

function addPath() {
  remaining.value.forEach((c) => addToCart(c.id, { price: pathPrice(c) }))
}
</script>

<template>
  <div class="space-y-5">
    <!-- Back -->
    <button type="button"
      class="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-[13px] py-[6px] text-xs font-medium text-[#666] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8F9FA] hover:shadow-sm active:translate-y-0"
      @click="emit('back')">
      <i class="fa-solid fa-chevron-left text-[14px]"></i>
      返回課程大廳
    </button>

    <!-- Breadcrumb -->
    <nav class="flex items-center gap-1.5 text-sm text-[#999]">
      <span v-for="(crumb, i) in path.breadcrumb" :key="i" class="flex items-center gap-1.5">
        <span :class="i === path.breadcrumb.length - 1 ? 'font-bold text-[#111]' : ''">{{ crumb }}</span>
        <span v-if="i < path.breadcrumb.length - 1" class="text-[#CCC]">›</span>
      </span>
    </nav>

    <!-- Path Hero -->
    <div class="space-y-5">
      <h1 class="whitespace-pre-line text-[26px] font-black leading-[36px] md:text-[32px] md:leading-[42px] tracking-[-0.64px] text-[#111]">{{
        path.title }}</h1>
      <p class="max-w-[600px] text-sm leading-[21px] text-[#555]">{{ path.description }}</p>
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
        <span v-for="stat in statItems" :key="stat.label"
          class="flex items-center gap-1.5 text-sm text-[#555]">
          <span>{{ stat.icon }}</span>
          <span>{{ stat.label }}</span>
        </span>
      </div>
    </div>

    <!-- Bundle pricing card -->
    <div class="rounded-xl border border-[#E4E6EA] bg-white p-5 md:p-7">
      <p class="text-xs font-medium text-[#888]">完整學習路徑</p>
      <div class="mt-2 flex items-baseline gap-2">
        <span class="text-[40px] font-black leading-[1] tracking-[-1px] text-[#111]">{{ stats.bundlePrice }}</span>
      </div>
      <p class="mt-1 text-xs text-[#999]">含 {{ stats.count }} 堂 · 省 {{ stats.bundleSave }}
      </p>
      <button v-if="remaining.length" @click="addPath"
        class="mt-5 w-full max-w-[280px] rounded-lg bg-[#1B3A5C] py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#17314d] hover:shadow-lg active:translate-y-0">
        {{ remaining.length < stats.count ? `將其餘 ${remaining.length} 堂加入購物車` : '整條路徑加入購物車' }} →
      </button>
      <p v-else class="mt-5 text-sm font-semibold text-[#1A5C3A]">✓ 這條路徑的課程都已擁有或在購物車中</p>
      <p class="mt-2 text-xs text-[#999]">已擁有的課程不會重複計費</p>
    </div>

    <!-- 學習路線介紹 -->
    <div v-if="path.roadmap" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-7">
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h2 class="text-lg font-bold text-[#111]">學習路線介紹</h2>
          <p class="mt-1 text-sm text-[#777]">跟著系統化的階段規劃，循序漸進達成學習目標</p>
        </div>
        <span class="rounded-full bg-[#EEF2F7] px-3 py-1 text-xs font-semibold text-[#3672B5]">
          共 {{ path.roadmap.length }} 個階段
        </span>
      </div>

      <div class="relative">
        <!-- 連接線 -->
        <div class="absolute left-[19px] top-5 bottom-5 w-0.5 rounded-full bg-gradient-to-b from-[#E4E6EA] to-[#E4E6EA]/30"></div>

        <div v-for="(step, idx) in path.roadmap" :key="idx" class="relative flex gap-5 pb-7 last:pb-0">
          <!-- 節點圖示 -->
          <div class="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
            :style="{ backgroundColor: step.color }">
            <i :class="step.icon" class="text-sm"></i>
          </div>
          <!-- 內容 -->
          <div class="flex-1 rounded-xl border border-[#E4E6EA] bg-[#FAFBFC] p-5 transition-all duration-200 hover:border-transparent hover:shadow-md"
            :style="{ '--hover-border': step.color + '50' }">
            <div class="flex items-center gap-2.5">
              <span class="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                :style="{ backgroundColor: step.color }">{{ step.stage }}</span>
              <h3 class="text-[15px] font-bold text-[#111]">{{ step.title }}</h3>
            </div>
            <p class="mt-2 text-[13px] leading-[21px] text-[#666]">{{ step.desc }}</p>
            <div class="mt-3 flex flex-wrap gap-1.5">
              <span v-for="skill in step.skills" :key="skill"
                class="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                :style="{ color: step.color, borderColor: step.color + '30', backgroundColor: step.color + '08' }">
                {{ skill }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Module groups -->
    <div v-for="group in moduleGroups" :key="group.name" class="space-y-4">
      <div class="flex items-center gap-3">
        <h2 class="text-lg font-bold text-[#111]">{{ group.name }}課程</h2>
        <span class="rounded-md bg-[#EEF2F7] px-2 py-0.5 text-xs font-medium text-[#3672B5]">{{
          group.courses.length }} 堂</span>
      </div>
      <CourseList :courses="group.courses" @toggle="emit('toggle', $event)" @prereq="emit('prereq', $event)" />
    </div>
  </div>
</template>
