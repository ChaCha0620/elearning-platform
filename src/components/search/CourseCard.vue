<script setup>
import { computed } from 'vue'
import AddButton from './AddButton.vue'
import CourseCover from '../common/CourseCover.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import PhraseText from '../common/PhraseText.js'

const props = defineProps({
  course: { type: Object, required: true },
  matchInfo: { type: Object, default: null }
})
const emit = defineEmits(['toggle', 'prereq'])
const link = computed(() => ({ name: 'courseDetail', params: { id: props.course.id } }))

/* 封面只放一個標籤：有診斷結果時看符合度，沒有才看熱門與新課 */
const badge = computed(() => {
  const m = props.matchInfo
  if (m?.isTop) return `最推薦 ${m.matchPercent}%`
  if (m) return m.matchPercent >= 20 ? `符合度 ${m.matchPercent}%` : ''
  return props.course.isHot ? '熱門' : props.course.isNew ? '新課' : ''
})
</script>

<template>
  <article class="group relative flex flex-col">
    <router-link :to="link" class="relative block overflow-hidden rounded-xl" tabindex="-1" aria-hidden="true">
      <CourseCover :course-id="course.id" class="aspect-[2/1]" />
      <span v-if="badge" class="absolute bottom-3 left-3 rounded-[6px] px-2 py-0.5 text-note font-bold" :class="matchInfo?.isTop ? 'bg-sun' : 'bg-white'">{{ badge }}</span>
    </router-link>
    <FavoriteButton :course-id="course.id" class="absolute right-3 top-3" />

    <h3 class="mt-4 text-lead leading-[1.5]"><router-link :to="link" class="hover:underline"><PhraseText :text="course.title" /></router-link></h3>
    <p class="mt-1 text-note text-ink-3">{{ course.level }}・{{ course.hours }} 小時<template v-if="course.rating">・<i class="fa-solid fa-star"></i> {{ course.rating }}（{{ course.students.toLocaleString() }} 位學生）</template></p>
    <p class="mt-2 line-clamp-2 text-ink-2">{{ course.description }}</p>
    <p v-if="matchInfo?.reasons?.length && matchInfo.matchPercent >= 50" class="mt-2 rounded-lg bg-sun-soft px-3 py-2 text-note">{{ matchInfo.reasons.join('、') }}</p>

    <div class="mt-auto flex items-center justify-between gap-3 pt-4">
      <p class="font-title text-h3 font-bold">{{ course.price }}</p>
      <AddButton :course="course" @toggle="emit('toggle', $event)" @prereq="emit('prereq', $event)" />
    </div>
  </article>
</template>
