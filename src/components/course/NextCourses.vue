<script setup>
import { computed } from 'vue'
import MiniCourse from '../common/MiniCourse.vue'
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
  <section v-if="mine || list.length" aria-label="接下來" class="panel grid gap-7">
    <div v-if="mine">
      <h2 class="panel-title">接著上手上的課</h2>
      <MiniCourse class="mt-3.5" :course="mine" :to="{ name: 'coursePlayer', params: { id: mine.id }, query: { lesson: lesson.no } }" :note="`${mine.status === 'in-progress' ? '從' : '開始上'} ${lesson.label} ${lesson.title}`">
        <span class="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-[13px] text-white transition-transform duration-300 ease-(--ease-spring) group-hover:scale-110"><AppIcon name="play-fill" /></span>
      </MiniCourse>
    </div>
    <div v-if="list.length">
      <h2 class="panel-title">學完這門，接得上這些</h2>
      <p class="mt-1 text-[14px] text-body">挑一門有興趣的就好，也可以<router-link :to="{ name: 'search', query: { by: 'gap' } }" class="font-semibold text-brand-deep underline underline-offset-4">依缺口找</router-link></p>
      <ul class="mt-3.5 grid gap-2.5">
        <li v-for="{ course: c, fit } in list" :key="c.id"><MiniCourse :course="c" :percent="fit?.percent" :note="`${c.level}・${c.hours} 小時・${c.price}`" /></li>
      </ul>
    </div>
  </section>
</template>
