<script setup>
import { computed } from 'vue'
import { getCourse } from '../../data/courses.js'
import { prerequisites } from '../../data/prerequisites.js'
import { useLearningStore } from '../../stores/learning.js'

const props = defineProps({ course: { type: Object, required: true } })
const emit = defineEmits(['cancel', 'confirm'])
const learning = useLearningStore()

const list = computed(() =>
  (prerequisites[props.course.id] || []).map((id) => ({
    id,
    title: getCourse(id).title,
    done: learning.enrolledCourse(id)?.status === 'completed'
  }))
)
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      @click.self="emit('cancel')">
      <div class="relative w-full max-w-[440px] rounded-2xl bg-white p-6 md:p-8 shadow-2xl">
        <!-- Close -->
        <button
          class="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full text-[#5F6673] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]"
          @click="emit('cancel')">
          <i class="fa-solid fa-xmark text-[20px]"></i>
        </button>

        <!-- Icon -->
        <div class="mb-4 flex size-12 items-center justify-center rounded-xl bg-[#FFF3E0]">
          <span class="text-xl">⚠</span>
        </div>

        <h2 class="text-lg font-bold text-[#111]">先修課程提醒</h2>
        <p class="mt-2 text-sm leading-relaxed text-[#555]">
          <span class="font-semibold text-[#1B3A5C]">{{ course.title }}</span>
          是進階程度的實戰課程，建議你先完成以下課程，以獲得最佳學習效果
        </p>

        <!-- Prereq list -->
        <ul class="mt-4 space-y-2">
          <li v-for="(item, i) in list" :key="item.id"
            class="flex items-center gap-3 rounded-lg bg-[#F8F9FA] px-4 py-3">
            <span
              class="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#3672B5]/10 text-xs font-bold text-[#3672B5]">{{
                i + 1 }}</span>
            <span class="text-sm text-[#333]">{{ item.title }}</span>
            <span v-if="item.done" class="ml-auto shrink-0 text-xs font-semibold text-[#1A5C3A]">✓ 已完成</span>
          </li>
        </ul>

        <!-- Actions -->
        <div class="mt-6 flex gap-3">
          <button
            class="flex-1 rounded-lg border border-[#E4E6EA] bg-white py-2.5 text-sm font-semibold text-[#555] transition-colors hover:bg-[#F3F4F6]"
            @click="emit('cancel')">
            取消
          </button>
          <button
            class="flex-1 rounded-lg bg-[#3672B5] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2D5F97]"
            @click="emit('confirm')">
            知道了，仍然加入
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
