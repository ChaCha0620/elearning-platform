<script setup>
import { computed } from 'vue'
import LevelTag from '../common/LevelTag.vue'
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
</script>

<template>
  <ol class="relative">
    <li v-for="({ course, from, to }, i) in rows" :key="course.id" class="relative flex gap-4 pb-3 last:pb-0">
      <span v-if="i < rows.length - 1" class="absolute left-[15px] top-8 bottom-0 w-0.5 rounded-full bg-[#E4E6EA]"></span>
      <span class="relative z-10 grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white" :style="{ background: color }">{{ i + 1 }}</span>
      <div class="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#E4E6EA] bg-[#FAFBFC] px-4 py-3">
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <LevelTag :level="course.level" />
          <router-link :to="{ name: 'courseDetail', params: { id: course.id } }" class="-my-1.5 min-w-0 flex-1 basis-[180px] py-1.5 text-[14px] font-bold text-[#111] hover:text-[#2D5F97] hover:underline">{{ course.title }}</router-link>
          <span class="text-[12px] text-[#666]">{{ course.hours }} 小時・第 {{ from }}{{ to > from ? `–${to}` : '' }} 週</span>
          <span class="text-[12px] font-semibold text-[#333]">{{ isOwned(course.id) ? '已擁有' : course.price }}</span>
        </div>
        <button v-if="removable" type="button" :aria-label="`移除「${course.title}」`" @click="emit('remove', course)"
          class="-my-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-[#6E6E6E] transition-colors hover:bg-[#FEF2F2] hover:text-[#C0392B]"><i class="fa-solid fa-xmark text-[14px]"></i></button>
      </div>
    </li>
  </ol>
</template>
