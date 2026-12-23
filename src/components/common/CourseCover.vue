<script setup>
import { computed } from 'vue'
import { getCourse } from '../../data/courses.js'
import { getStation } from '../../data/learningPaths.js'

/**
 * 課程封面是路線圖上的一小塊：顏色代表領域，站裡的圖示代表主要工具，底色代表程度
 * （基礎＝淺色、進階＝路線色、實戰＝墨黑）。由資料畫出來，不必等圖片載入。
 */
const props = defineProps({
  courseId: { type: Number, required: true },
  /** 清單裡的小縮圖只放站碼 */
  compact: { type: Boolean, default: false }
})

const toolIcons = {
  React: 'fa-brands fa-react', Vue: 'fa-brands fa-vuejs', JavaScript: 'fa-brands fa-js', Bootstrap: 'fa-brands fa-bootstrap',
  'Node.js': 'fa-brands fa-node-js', Docker: 'fa-brands fa-docker', Python: 'fa-brands fa-python', Figma: 'fa-brands fa-figma',
  Tailwind: 'fa-solid fa-wind', TypeScript: 'fa-solid fa-t', 'Next.js': 'fa-solid fa-n', Nuxt: 'fa-solid fa-mountain',
  PostgreSQL: 'fa-solid fa-database', MongoDB: 'fa-solid fa-leaf', TensorFlow: 'fa-solid fa-brain', Illustrator: 'fa-solid fa-bezier-curve',
  Photoshop: 'fa-solid fa-image', InDesign: 'fa-solid fa-newspaper', GA4: 'fa-solid fa-chart-pie'
}
/* 每條線都經過正中央的站 (160, 80)，轉彎一律 45 度 */
const tracks = ['M-40 80H360', 'M-40 0H60L140 80H360', 'M-40 80H190L290 180', 'M-40 150H60L130 80H210L280 10H360', 'M30 -40V10L100 80H360', 'M-40 80H200L280 0V-40']

const course = computed(() => getCourse(props.courseId))
const station = computed(() => getStation(props.courseId))
const icon = computed(() => toolIcons[course.value.framework] || station.value.line.icon)
const track = computed(() => tracks[props.courseId % tracks.length])
const look = computed(() => {
  const { color } = station.value
  const tint = (n) => `color-mix(in srgb, ${color} ${n}%, #fff)`
  return {
    基礎: { bg: tint(16), line: color, disc: '#fff', icon: color, tag: color, tagText: '#fff' },
    進階: { bg: color, line: '#fff', disc: color, icon: '#fff', tag: '#fff', tagText: color },
    實戰: { bg: '#16181D', line: tint(72), disc: '#16181D', icon: '#fff', tag: tint(72), tagText: '#16181D' }
  }[course.value.level]
})
</script>

<template>
  <div v-if="compact" class="grid place-items-center overflow-hidden font-title text-ui font-bold tabular-nums text-white" aria-hidden="true" :style="{ background: station.color }">{{ station.code }}</div>
  <div v-else class="relative overflow-hidden" aria-hidden="true" :style="{ background: look.bg }">
    <svg class="absolute inset-0 size-full" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linejoin="round">
      <!-- 實戰課整合好幾門課，畫成多條線交會的轉乘站 -->
      <path v-if="course.level === '實戰'" d="M160 -20V180M60 -20L260 180" stroke="#fff" stroke-opacity=".22" stroke-width="10" />
      <path :d="track" :stroke="look.line" stroke-width="12" />
    </svg>
    <span class="absolute left-1/2 top-1/2 grid size-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[8px] text-[28px]"
      :style="{ borderColor: look.line, background: look.disc, color: look.icon }"><i :class="icon"></i></span>
    <span class="absolute left-3 top-3 rounded-[6px] px-2 py-0.5 font-title text-note font-bold tabular-nums" :style="{ background: look.tag, color: look.tagText }">{{ station.code }}</span>
  </div>
</template>
