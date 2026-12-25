<script setup>
import { computed } from 'vue'
import MiniCourse from '../common/MiniCourse.vue'
import { useFit } from '../../composables/useFit.js'
import { useCart } from '../../composables/useCart.js'
import { useCompare } from '../../composables/useCompare.js'
import { coursesInTopic } from '../../data/courses.js'

/** 同主題由基礎到實戰：覺得太難或太簡單，直接換一門 */
const props = defineProps({ course: { type: Object, required: true } })
const { fit } = useFit()
const { isOwned } = useCart()
const { openCompare } = useCompare()
const list = computed(() => coursesInTopic(props.course).map((c) => ({ ...c, fit: fit(c), owned: isOwned(c.id) })))
</script>

<template>
  <section v-if="list.length > 1" aria-labelledby="levels-title" class="panel">
    <h2 id="levels-title" class="panel-title">太難或太簡單？換一個程度</h2>
    <p class="mt-1 text-[14px] text-body">「{{ course.topic }}」的 {{ list.length }} 門課都可以單獨選</p>
    <ul class="mt-4 grid gap-2.5">
      <li v-for="c in list" :key="c.id"><MiniCourse :course="c" :current="c.id === course.id" :percent="c.fit?.percent" :note="c.id === course.id ? `${c.level}・你正在看這門` : `${c.level}・${c.owned ? '已擁有' : c.price}`" /></li>
    </ul>
    <button type="button" class="dot-link mt-2" @click="openCompare({ title: `並排比較「${course.topic}」的 ${list.length} 門課`, ids: list.map((c) => c.id) })">並排比較這 {{ list.length }} 門</button>
  </section>
</template>
