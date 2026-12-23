<script setup>
import { computed } from 'vue'
import { getCourse } from '../../data/courses.js'
import { getDomain } from '../../data/learningPaths.js'

/* 課程封面由資料產生：顏色代表領域、圖示代表主要工具，不必等外部圖片載入 */
const props = defineProps({
  courseId: { type: Number, required: true },
  /** 清單裡的小縮圖只留圖示 */
  compact: { type: Boolean, default: false }
})

const toolIcons = {
  React: 'fa-brands fa-react', Vue: 'fa-brands fa-vuejs', JavaScript: 'fa-brands fa-js', Bootstrap: 'fa-brands fa-bootstrap',
  'Node.js': 'fa-brands fa-node-js', Docker: 'fa-brands fa-docker', Python: 'fa-brands fa-python', Figma: 'fa-brands fa-figma',
  Tailwind: 'fa-solid fa-wind', TypeScript: 'fa-solid fa-t', 'Next.js': 'fa-solid fa-n', Nuxt: 'fa-solid fa-mountain',
  PostgreSQL: 'fa-solid fa-database', MongoDB: 'fa-solid fa-leaf', TensorFlow: 'fa-solid fa-brain', Illustrator: 'fa-solid fa-bezier-curve',
  Photoshop: 'fa-solid fa-image', InDesign: 'fa-solid fa-newspaper', GA4: 'fa-solid fa-chart-pie'
}

const course = computed(() => getCourse(props.courseId))
const domain = computed(() => getDomain(course.value.category))
const icon = computed(() => toolIcons[course.value.framework] || domain.value.icon)
/* 同領域的課用不同的花紋與角度，排在一起才分得出來 */
const variant = computed(() => props.courseId % 4)
const angle = computed(() => 115 + (props.courseId % 5) * 14)
</script>

<template>
  <div class="relative overflow-hidden" aria-hidden="true"
    :style="{ background: `linear-gradient(${angle}deg, #0D2238 0%, ${domain.color} 78%)` }">
    <svg v-if="!compact" class="absolute inset-0 size-full text-white" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" fill="none"
      stroke="currentColor">
      <g v-if="variant === 0" opacity=".16"><circle v-for="r in 5" :key="r" cx="250" cy="80" :r="r * 28" /></g>
      <g v-else-if="variant === 1" opacity=".14"><path v-for="i in 9" :key="i" :d="`M${i * 44 - 90} 170 L${i * 44 + 40} -10`" stroke-width="10" /></g>
      <g v-else-if="variant === 2" opacity=".16"><path v-for="i in 6" :key="i" :d="`M-10 ${i * 26 + 4} C 80 ${i * 26 - 46}, 190 ${i * 26 + 54}, 330 ${i * 26 - 16}`" /></g>
      <g v-else opacity=".3" fill="currentColor" stroke="none"><template v-for="y in 6" :key="y"><circle v-for="x in 11" :key="x" :cx="x * 30 - 20" :cy="y * 28 - 18" r="1.6" /></template></g>
    </svg>
    <i :class="[icon, compact ? 'text-[20px]' : 'text-[52px]']"
      class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_6px_16px_rgba(0,0,0,.28)]"></i>
  </div>
</template>
