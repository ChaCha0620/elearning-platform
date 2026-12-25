<script setup>
import { computed, onBeforeUnmount, watchEffect } from 'vue'
import CourseArt from '../common/CourseArt.vue'
import { useAddCourse } from '../../composables/useAddCourse.js'
import { useBottomBar } from '../../composables/useBottomBar.js'
import { useCart } from '../../composables/useCart.js'
import { useFit } from '../../composables/useFit.js'
import { tierOf } from '../../utils/pricing.js'

/** 購買按鈕捲出畫面後，在底部接手；加入之後換回全站的黑色購物列 */
const props = defineProps({
  course: { type: Object, required: true },
  /* 頁首的購買按鈕還看得到時就不出現 */
  hidden: { type: Boolean, default: false }
})
const { toggle, isInCart } = useAddCourse()
const { cartCount } = useCart()
const { fit } = useFit()
const { purchasing } = useBottomBar()

const visible = computed(() => !props.hidden && !isInCart(props.course.id))
const percent = computed(() => fit(props.course)?.percent)
/* 加進來之後會多拿到的折扣 */
const tier = computed(() => tierOf(cartCount.value + 1))

watchEffect(() => {
  purchasing.value = visible.value
  document.body.classList.toggle('has-purchase-bar', visible.value)
})
onBeforeUnmount(() => {
  purchasing.value = false
  document.body.classList.remove('has-purchase-bar')
})
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-500 ease-(--ease-spring)" enter-from-class="translate-y-24 opacity-0" leave-active-class="transition duration-250 ease-in" leave-to-class="translate-y-10 opacity-0">
      <section v-if="visible" aria-label="加入這門課" class="fixed bottom-4 right-4 z-40 flex items-center gap-4 rounded-[24px] bg-ink p-2 text-white shadow-xl max-sm:left-4 md:bottom-6 md:right-6">
        <CourseArt :course="course" kind="thumb" class="h-14 w-[88px] shrink-0 rounded-[17px]" />
        <div class="mr-auto min-w-0">
          <p class="max-w-[260px] truncate text-[14px] text-white/85 max-sm:hidden">{{ course.title }}</p>
          <p class="flex flex-wrap items-baseline gap-x-2">
            <span class="font-display text-[22px] leading-tight">{{ course.price }}</span>
            <span class="whitespace-nowrap text-[13px] font-semibold text-sun">{{ percent ? `適配度 ${percent}%` : `加入後 ${tier.label}` }}</span>
          </p>
        </div>
        <button type="button" class="btn btn-light shrink-0" @click="toggle(course)"><AppIcon name="bag" class="max-sm:hidden" />加入<span class="max-sm:hidden">購物車</span></button>
      </section>
    </Transition>
  </Teleport>
</template>
