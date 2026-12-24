<script setup>
import { computed } from 'vue'
import LevelTag from '../common/LevelTag.vue'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { useUpNext } from '../../composables/useUpNext.js'
import { courses } from '../../data/courses.js'
import { useLearningStore } from '../../stores/learning.js'
import { missingPrereqs } from '../../utils/fit.js'

/** 上完這門之後：手上還有課就先接著上，再列出學完這門就接得上的課（其他先修都已具備），不替使用者決定 */
const props = defineProps({ course: { type: Object, required: true } })
const learning = useLearningStore()
const { isOwned } = useCart()
const { rank, user } = useFit()
const upNext = useUpNext()

const mine = computed(() => (learning.enrolledCourse(props.course.id)?.status === 'completed' ? upNext.value : null))
const lesson = computed(() => learning.nextLesson(mine.value.id))
const list = computed(() => {
  const next = courses.filter((c) => c.requires.includes(props.course.id) && !isOwned(c.id) && !missingPrereqs(c, user.value).length)
  return rank(next).items.slice(0, 3)
})
</script>

<template>
  <section v-if="mine || list.length" aria-label="接下來" class="flex flex-col gap-5 rounded-2xl border border-[#E5E7EB] bg-white p-[22px]">
    <div v-if="mine">
      <h2 class="text-[15px] font-extrabold text-[#111]">接著上手上的課</h2>
      <router-link :to="{ name: 'coursePlayer', params: { id: mine.id }, query: { lesson: lesson.no } }" class="mt-3 flex items-center gap-3 rounded-lg border border-[#D3DEEA] bg-[#EEF2F7] px-3 py-2.5 transition-colors hover:border-[#9DB4CC]">
        <span class="grid size-8 shrink-0 place-items-center rounded-full bg-[#2563EB]"><i class="fa-solid fa-play text-[11px] text-white"></i></span>
        <span class="min-w-0 flex-1"><span class="block text-[13px] font-semibold leading-[18px] text-[#222]">{{ mine.title }}</span><span class="mt-0.5 block text-[12px] text-[#555]">{{ mine.status === 'in-progress' ? '從' : '開始上' }} {{ lesson.label }} {{ lesson.title }}</span></span>
      </router-link>
    </div>
    <div v-if="list.length">
      <h2 class="text-[15px] font-extrabold text-[#111]">學完這門，接得上這些</h2>
      <p class="mt-1 text-[13px] text-[#666]">挑一門有興趣的就好，也可以<router-link :to="{ name: 'search', query: { by: 'gap' } }" class="font-semibold text-[#3672B5] hover:underline">依缺口找</router-link></p>
      <ul class="mt-3 space-y-1.5">
        <li v-for="{ course: c, fit } in list" :key="c.id">
          <router-link :to="{ name: 'courseDetail', params: { id: c.id } }" class="flex items-start gap-2.5 rounded-lg border border-[#E4E6EA] px-3 py-2.5 transition-colors hover:border-[#9DB4CC] hover:bg-[#FAFBFC]">
            <LevelTag :level="c.level" />
            <span class="min-w-0 flex-1"><span class="block text-[13px] font-semibold leading-[18px] text-[#222]">{{ c.title }}</span><span class="mt-0.5 block text-[12px] text-[#666]">{{ c.topic }} · {{ c.hours }} 小時 · {{ c.price }}</span></span>
            <span v-if="fit" class="shrink-0 text-[13px] font-bold" :style="{ color: fit.verdict.color }">{{ fit.percent }}%</span>
          </router-link>
        </li>
      </ul>
    </div>
  </section>
</template>
