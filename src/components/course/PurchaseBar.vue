<script setup>
import { computed, onBeforeUnmount, watchEffect } from 'vue'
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
    <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="translate-y-6 opacity-0" leave-active-class="transition duration-200 ease-in" leave-to-class="translate-y-6 opacity-0">
      <section v-if="visible" aria-label="加入這門課"
        class="fixed bottom-4 right-4 z-40 flex items-center gap-4 rounded-[14px] bg-[#111] py-2 pl-5 pr-2 shadow-[0_16px_48px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.06)] max-sm:left-4 md:bottom-6 md:right-6">
        <div class="mr-auto min-w-0">
          <p class="max-w-[240px] truncate text-[13px] font-medium text-white/85 max-sm:hidden">{{ course.title }}</p>
          <p class="flex items-baseline gap-2">
            <span class="text-[20px] font-black leading-tight tracking-tight text-white">{{ course.price }}</span>
            <span class="whitespace-nowrap text-[12px] font-semibold text-[#F5D87A]">{{ percent ? `適配度 ${percent}%` : `加入後 ${tier.label}` }}</span>
          </p>
        </div>
        <button type="button" class="min-h-11 shrink-0 rounded-[9px] bg-white px-5 text-[14px] font-extrabold text-[#111] transition-all duration-150 hover:bg-[#F3F4F6] active:scale-[0.97]" @click="toggle(course)">加入購物車</button>
      </section>
    </Transition>
  </Teleport>
</template>
