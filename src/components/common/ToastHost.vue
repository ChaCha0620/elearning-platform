<script setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useCart } from '../../composables/useCart.js'
import { useToast } from '../../composables/useToast.js'

const { toasts, dismiss } = useToast()
/* 右下角有購物車列時往上讓開 */
const route = useRoute()
const { cartCount } = useCart()
const raised = computed(() => cartCount.value > 0 && route.name === 'search')
/* 已經在結帳頁，就不用再提示去結帳 */
watch(() => route.name, (name) => {
  if (name === 'checkout') toasts.value.filter((t) => t.action === '去結帳').forEach((t) => dismiss(t.id))
})
const icons = {
  success: 'fa-solid fa-check',
  error: 'fa-solid fa-circle-exclamation',
  info: 'fa-solid fa-circle-info',
  award: 'fa-solid fa-trophy'
}

function run(t) {
  t.onAction?.()
  dismiss(t.id)
}
</script>

<template>
  <Teleport to="body">
    <div role="status" aria-live="polite"
      :class="raised ? 'bottom-[156px] md:bottom-[100px]' : 'bottom-[84px] md:bottom-8'"
      class="pointer-events-none fixed inset-x-0 z-[120] flex flex-col-reverse items-center gap-2 px-4">
      <TransitionGroup name="toast">
        <div v-for="t in toasts" :key="t.id" class="on-ink flex max-w-full items-center gap-3 rounded-lg bg-ink px-5 py-3.5 text-ui font-medium text-white shadow-float">
          <i :class="icons[t.type]" class="text-sun"></i>
          <span>{{ t.message }}</span>
          <button v-if="t.action" type="button" class="pointer-events-auto ml-2 shrink-0 font-bold text-sun underline underline-offset-4" @click="run(t)">{{ t.action }}</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active, .toast-move { transition: all .2s ease; }
.toast-enter-from { opacity: 0; transform: translateY(10px); }
.toast-leave-to { opacity: 0; }
</style>
