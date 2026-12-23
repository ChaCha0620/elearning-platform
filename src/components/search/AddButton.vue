<script setup>
import { computed } from 'vue'
import { useCart } from '../../composables/useCart.js'

/* 一門課在任何列表裡的動作都一樣：加入、已加入（再按移除）、去上課 */
const props = defineProps({ course: { type: Object, required: true } })
const emit = defineEmits(['toggle', 'prereq'])
const { isInCart, isOwned } = useCart()
const added = computed(() => isInCart(props.course.id))

function click() {
  if (!added.value && props.course.module === '實戰') emit('prereq', props.course)
  else emit('toggle', props.course.id)
}
</script>

<template>
  <router-link v-if="isOwned(course.id)" :to="{ name: 'coursePlayer', params: { id: course.id } }" class="btn btn-ghost">去上課</router-link>
  <button v-else type="button" class="btn" :class="added ? '!bg-ok-soft !text-ok' : 'btn-ghost'" :aria-pressed="added" :aria-label="`${added ? '已加入' : '加入購物車'}：${course.title}`"
    :title="added ? '再按一次可移除' : ''" @click="click"><i v-if="added" class="fa-solid fa-check"></i>{{ added ? '已加入' : '加入購物車' }}</button>
</template>
