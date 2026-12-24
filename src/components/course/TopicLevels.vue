<script setup>
import { computed } from 'vue'
import LevelTag from '../common/LevelTag.vue'
import { useFit } from '../../composables/useFit.js'
import { useCart } from '../../composables/useCart.js'
import { coursesInTopic } from '../../data/courses.js'

/** 同主題由基礎到實戰：覺得太難或太簡單，直接換一門 */
const props = defineProps({ course: { type: Object, required: true } })
const { fit } = useFit()
const { isOwned } = useCart()
const list = computed(() => coursesInTopic(props.course).map((c) => ({ ...c, fit: fit(c), owned: isOwned(c.id) })))
</script>

<template>
  <section v-if="list.length > 1" aria-labelledby="levels-title" class="rounded-2xl border border-[#E4E6EA] bg-white p-5 md:p-[22px]">
    <h2 id="levels-title" class="text-[15px] font-extrabold text-[#111]">太難或太簡單？換一個程度</h2>
    <p class="mt-1 text-[13px] text-[#666]">「{{ course.topic }}」的 {{ list.length }} 門課都可以單獨選</p>
    <ul class="mt-3 space-y-1.5">
      <li v-for="c in list" :key="c.id">
        <component :is="c.id === course.id ? 'div' : 'router-link'" :to="c.id === course.id ? undefined : { name: 'courseDetail', params: { id: c.id } }" :aria-current="c.id === course.id ? 'true' : undefined"
          class="flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors" :class="c.id === course.id ? 'border-[#1B3A5C] bg-[#EEF2F7]' : 'border-[#E4E6EA] hover:border-[#9DB4CC] hover:bg-[#FAFBFC]'">
          <LevelTag :level="c.level" />
          <span class="min-w-0 flex-1">
            <span class="block text-[13px] font-semibold leading-[18px] text-[#222]">{{ c.title }}</span>
            <span class="mt-0.5 block text-[12px] text-[#666]">{{ c.id === course.id ? '你正在看這門' : c.owned ? '已擁有' : `${c.hours} 小時 · ${c.price}` }}</span>
          </span>
          <span v-if="c.fit" class="shrink-0 text-[13px] font-bold" :style="{ color: c.fit.verdict.color }">{{ c.fit.percent }}%</span>
        </component>
      </li>
    </ul>
  </section>
</template>
