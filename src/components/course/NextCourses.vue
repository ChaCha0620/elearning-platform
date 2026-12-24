<script setup>
import { computed } from 'vue'
import LevelTag from '../common/LevelTag.vue'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { courses } from '../../data/courses.js'
import { missingPrereqs } from '../../utils/fit.js'

/** 學完這門就接得上的課（其他先修都已具備）；列出選項，不替使用者決定 */
const props = defineProps({ course: { type: Object, required: true } })
const { isOwned } = useCart()
const { rank, user } = useFit()

const list = computed(() => {
  const next = courses.filter((c) => c.requires.includes(props.course.id) && !isOwned(c.id) && !missingPrereqs(c, user.value).length)
  return rank(next).items.slice(0, 3)
})
</script>

<template>
  <section v-if="list.length" aria-labelledby="next-title" class="rounded-2xl border border-[#E5E7EB] bg-white p-[22px]">
    <h2 id="next-title" class="text-[15px] font-extrabold text-[#111]">學完這門，接得上這些</h2>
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
  </section>
</template>
