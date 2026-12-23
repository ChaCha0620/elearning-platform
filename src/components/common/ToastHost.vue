<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCart } from '../../composables/useCart.js'
import { useToast } from '../../composables/useToast.js'

const { toasts, dismiss } = useToast()
/* 右下角有購物車列時往上讓開 */
const route = useRoute()
const { cartCount } = useCart()
const raised = computed(() => cartCount.value > 0 && ['home', 'search'].includes(route.name))
const icons = {
  success: 'fa-solid fa-circle-check text-[#4ADE80]',
  error: 'fa-solid fa-circle-exclamation text-[#F87171]',
  info: 'fa-solid fa-circle-info text-[#60A5FA]',
  award: 'fa-solid fa-trophy text-[#F5C842]'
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
        <div v-for="t in toasts" :key="t.id"
          class="flex max-w-full items-center gap-3 rounded-xl bg-[#1a1a1a] px-4 py-3 text-[13px] font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.28)]">
          <i :class="icons[t.type]"></i>
          <span>{{ t.message }}</span>
          <button v-if="t.action" class="pointer-events-auto shrink-0 font-bold text-[#93C5FD] hover:underline" @click="run(t)">{{ t.action }}</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active, .toast-move { transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1); }
.toast-enter-from { opacity: 0; transform: translateY(14px) scale(0.96); }
.toast-leave-to { opacity: 0; transform: translateY(8px); }
</style>
