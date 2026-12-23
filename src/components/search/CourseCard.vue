<script setup>
import { computed } from 'vue'
import CourseCover from '../common/CourseCover.vue'
import FavoriteButton from '../common/FavoriteButton.vue'
import { useCart } from '../../composables/useCart.js'

const props = defineProps({
  course: {
    type: Object,
    required: true
  },
  matchInfo: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['toggle', 'prereq'])

const { isInCart, isOwned } = useCart()

const owned = computed(() => isOwned(props.course.id))
const added = computed(() => isInCart(props.course.id))

const link = computed(() => ({ name: 'courseDetail', params: { id: props.course.id } }))

/* 封面只放一個標籤：有診斷結果時看符合度，沒有才看熱門與新課 */
const badge = computed(() => {
  const m = props.matchInfo
  if (m?.isTop) return { text: `最推薦 ${m.matchPercent}%`, class: 'bg-[#F5C842] text-[#111]' }
  if (m) return m.matchPercent >= 20 ? { text: `符合度 ${m.matchPercent}%`, class: 'bg-white text-[#1B3A5C]' } : null
  if (props.course.isHot) return { text: '熱門', class: 'bg-white text-[#B42318]' }
  if (props.course.isNew) return { text: '新課', class: 'bg-white text-[#1A5C3A]' }
  return null
})

function handleClick() {
  if (!added.value && props.course.module === '實戰') {
    emit('prereq', props.course)
  } else {
    emit('toggle', props.course.id)
  }
}
</script>

<template>
  <article
    class="group relative flex flex-col overflow-hidden rounded-[14px] border border-[#E4E6EA] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg">
    <router-link :to="link" class="relative block h-36 overflow-hidden" tabindex="-1" aria-hidden="true">
      <CourseCover :course-id="course.id" class="size-full transition-transform duration-300 group-hover:scale-105" />
      <span v-if="badge" class="absolute left-3 top-3 rounded-[6px] px-2 py-1 text-[12px] font-bold" :class="badge.class">{{ badge.text }}</span>
    </router-link>
    <FavoriteButton :course-id="course.id" class="absolute right-3 top-3" />

    <div class="flex flex-1 flex-col px-[18px] pb-[18px] pt-4">
      <p class="text-[12px] font-semibold text-[#555]">{{ course.level }}<template v-if="course.framework">・{{ course.framework }}</template>・{{ course.hours }} 小時</p>
      <h3 class="mt-1 text-[16px] font-extrabold leading-[1.45] text-[#111]">
        <router-link :to="link" class="hover:text-[#3672B5]">{{ course.title }}</router-link>
      </h3>
      <p class="mt-1.5 line-clamp-2 text-[13px] leading-[1.65] text-[#555]">{{ course.description }}</p>
      <p v-if="matchInfo?.reasons?.length && matchInfo.matchPercent >= 50"
        class="mt-2.5 rounded-[8px] bg-[#E8EFF7] px-3 py-2 text-[12px] leading-[1.6] text-[#1B3A5C]">{{ matchInfo.reasons.join('、') }}</p>
      <p v-if="course.rating" class="mt-2.5 text-[12px] text-[#5F6673]">
        <i class="fa-solid fa-star mr-1 text-[#D97706]"></i><b class="text-[#333]">{{ course.rating }}</b>（{{ course.students.toLocaleString() }} 位學生）
      </p>

      <div class="mt-auto flex items-center justify-between gap-3 pt-4">
        <p v-if="owned" class="text-[13px] font-bold text-[#1A5C3A]"><i class="fa-solid fa-circle-check mr-1"></i>已擁有</p>
        <p v-else class="text-[21px] font-black leading-none tracking-[-0.02em] text-[#111]">{{ course.price }}</p>
        <router-link v-if="owned" :to="{ name: 'coursePlayer', params: { id: course.id } }" class="btn">去上課</router-link>
        <button v-else type="button" class="btn" :class="added && '!bg-[#E3F1E8] !text-[#1A5C3A]'" :aria-pressed="added"
          :title="added ? '再按一次可移除' : ''" @click="handleClick">{{ added ? '✓ 已加入' : '加入購物車' }}</button>
      </div>
    </div>
  </article>
</template>
