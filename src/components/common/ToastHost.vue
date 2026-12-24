<script setup>
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '../../composables/useToast.js'

const route = useRoute()
const router = useRouter()
const { toasts, dismiss } = useToast()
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

watch(() => route.path, (path) => {
  for (const t of toasts.value) if (t.to && router.resolve(t.to).path === path) dismiss(t.id)
})
</script>

<template>
  <Teleport to="body">
    <div role="status" aria-live="polite"
      class="no-print pointer-events-none fixed inset-x-0 top-24 z-[120] flex flex-col items-center gap-2 px-4">
      <TransitionGroup name="toast">
        <div v-for="t in toasts" :key="t.id"
          class="pointer-events-auto flex max-w-full items-center gap-3 rounded-xl bg-[#1a1a1a] px-4 py-3 text-[13px] font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.28)]">
          <i :class="icons[t.type]"></i>
          <span>{{ t.message }}</span>
          <router-link v-if="t.to" :to="t.to" class="shrink-0 font-bold text-[#93C5FD] hover:underline" @click="dismiss(t.id)">{{ t.action }}</router-link>
          <button v-else-if="t.action" class="shrink-0 font-bold text-[#93C5FD] hover:underline" @click="run(t)">{{ t.action }}</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active, .toast-move { transition: all 0.28s cubic-bezier(0.4, 0, 0.2, 1); }
.toast-enter-from { opacity: 0; transform: translateY(-12px) scale(0.96); }
.toast-leave-to { opacity: 0; transform: translateY(-8px); }
</style>
