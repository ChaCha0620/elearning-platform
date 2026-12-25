<script setup>
import CourseArt from '../common/CourseArt.vue'
import { getCourse } from '../../data/courses.js'
import { duration } from '../../utils/format.js'

defineProps({
  /** 還沒上完的已購課程，依建議的順序 */
  courses: { type: Array, required: true },
  selected: { type: Array, required: true },
  /** 剛買的課程 id */
  fresh: { type: Array, default: () => [] }
})
defineEmits(['toggle'])
</script>

<template>
  <div class="flex-1 overflow-y-auto bg-page px-4 py-5 md:px-8">
    <h3 class="font-sans text-[14px] text-body">{{ fresh.length ? '剛買的課已經勾好，其他已購課程列在下面' : '上到一半的排在前面，其餘由基礎到實戰' }}</h3>
    <div class="mt-3 grid gap-3">
      <label v-for="c in courses" :key="c.id" class="flex cursor-pointer items-center gap-3.5 rounded-[22px] bg-white p-2.5 pr-4 shadow-sm ring-2 ring-inset transition-[box-shadow,--tw-ring-color] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand md:gap-5 md:pr-6"
        :class="selected.includes(c.id) ? 'ring-(--c)' : 'ring-transparent hover:shadow-md'" :style="{ '--c': c.color }">
        <input type="checkbox" class="sr-only" :checked="selected.includes(c.id)" @change="$emit('toggle', c.id)" />
        <CourseArt :course="getCourse(c.id)" kind="thumb" class="h-[62px] w-[82px] shrink-0 rounded-[14px] md:h-[76px] md:w-[120px]" />
        <span class="min-w-0 flex-1">
          <span class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span class="font-display text-[17px] leading-[1.4] text-ink">{{ c.title }}</span>
            <span v-if="fresh.includes(c.id)" class="rounded-full bg-sun px-2.5 py-1 text-[12px] font-semibold leading-none text-ink">剛購買</span>
          </span>
          <span class="mt-0.5 block text-[14px] leading-[1.5] text-mute">{{ c.level }}・<span class="max-sm:hidden">{{ c.instructor }}・</span>還剩 {{ duration(c.hoursLeft) }}</span>
          <span class="mt-1.5 flex items-center gap-2.5 text-[13px] text-body">
            <span class="h-2 max-w-[260px] flex-1 overflow-hidden rounded-full bg-track"><span class="block h-full rounded-full transition-all" :style="{ width: c.progress + '%', backgroundColor: c.color }"></span></span>已完成 {{ c.progress }}%
          </span>
        </span>
        <span class="grid size-8 shrink-0 place-items-center rounded-full text-[16px] text-white transition-[background-color,scale] duration-300 ease-(--ease-spring)" :class="selected.includes(c.id) ? 'scale-110 bg-(--c)' : 'ring-[3px] ring-inset ring-track'"><AppIcon v-if="selected.includes(c.id)" name="check" /></span>
      </label>
    </div>
  </div>
</template>
