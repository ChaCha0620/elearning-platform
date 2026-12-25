<script setup>
import { computed } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import LevelDots from '../common/LevelDots.vue'
import { useCart } from '../../composables/useCart.js'
import { weeksFor } from '../../utils/fit.js'

/** 照學習順序排好的模組，附上預計第幾週上到；移除鈕交給外層處理 */
const props = defineProps({
  courses: { type: Array, required: true },
  hours: { type: Number, required: true },
  removable: { type: Boolean, default: true },
  color: { type: String, default: '#3672B5' }
})
const emit = defineEmits(['remove'])
const { isOwned } = useCart()

const rows = computed(() => {
  let used = 0
  return props.courses.map((course) => {
    const from = Math.floor(used / props.hours) + 1
    used += course.hours
    return { course, from, to: Math.max(from, weeksFor(used, props.hours)) }
  })
})
const weekText = (from, to) => `第 ${from}${to > from ? `–${to}` : ''} 週`
</script>

<template>
  <TransitionGroup name="list" tag="ol" class="relative">
    <li v-for="({ course, from, to }, i) in rows" :key="course.id" class="relative flex gap-3 pb-3 last:pb-0 md:gap-4">
      <!-- 點連成線：由上往下就是建議的順序 -->
      <span v-if="i < rows.length - 1" class="absolute bottom-[-14px] left-[17px] top-[58px] border-l-[3px] border-dotted" :style="{ borderColor: color }"></span>
      <span class="relative z-10 mt-[18px] grid size-9 shrink-0 place-items-center rounded-full font-display text-[16px] text-white" :style="{ background: color }">{{ i + 1 }}</span>
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 rounded-[20px] bg-white p-2 pr-3 shadow-sm">
        <CourseArt :course="course" kind="thumb" class="h-[58px] w-[92px] shrink-0 rounded-[14px] max-sm:h-11 max-sm:w-[66px]" />
        <div class="min-w-0 flex-1">
          <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="font-display text-[16px] leading-[1.4] text-ink hover:underline">{{ course.title }}</router-link>
          <p class="mt-0.5 text-[14px] text-mute max-sm:hidden"><LevelDots :level="course.level" class="mr-1.5" :style="{ color }" />{{ course.level }}・{{ course.hours }} 小時・<span class="whitespace-nowrap">{{ weekText(from, to) }}</span></p>
        </div>
        <span class="shrink-0 font-display text-[16px] text-ink max-sm:hidden">{{ isOwned(course.id) ? '已擁有' : course.price }}</span>
        <button v-if="removable" type="button" :aria-label="`移除「${course.title}」`" class="icon-btn -mr-1 size-9! text-[15px]! hover:bg-bad-soft! hover:text-bad!" @click="emit('remove', course)"><AppIcon name="x" /></button>
        <!-- 手機：課名獨佔一行，其餘資訊放下面 -->
        <p class="mt-1.5 flex w-full flex-wrap items-baseline justify-between gap-x-3 px-1 pb-0.5 text-[14px] text-mute sm:hidden">
          <span><LevelDots :level="course.level" class="mr-1.5" :style="{ color }" />{{ course.level }}・{{ course.hours }} 小時・<span class="whitespace-nowrap">{{ weekText(from, to) }}</span></span>
          <span class="font-display text-[15px] text-ink">{{ isOwned(course.id) ? '已擁有' : course.price }}</span>
        </p>
      </div>
    </li>
  </TransitionGroup>
</template>
