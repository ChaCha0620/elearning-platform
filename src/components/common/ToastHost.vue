<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '../../composables/useToast.js'

const route = useRoute()
const router = useRouter()
const { toasts, dismiss } = useToast()
const icons = {
  success: { name: 'check', class: 'bg-mint text-ink' },
  error: { name: 'warning-fill', class: 'bg-coral text-ink' },
  info: { name: 'info', class: 'bg-sky text-ink' },
  award: { name: 'trophy-fill', class: 'bg-sun text-ink' }
}

/* 手機的提示在底部；螢幕鍵盤打開時，要浮在鍵盤上面 */
const keyboard = ref(0)
const view = window.visualViewport
const measure = () => { keyboard.value = Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) }
onMounted(() => view?.addEventListener('resize', measure))
onBeforeUnmount(() => view?.removeEventListener('resize', measure))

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
    <div role="status" aria-live="polite" class="toast-host no-print pointer-events-none fixed inset-x-0 top-24 z-[120] flex flex-col items-center gap-2.5 px-4" :style="{ '--keyboard': keyboard + 'px' }">
      <TransitionGroup name="toast">
        <div v-for="t in toasts" :key="t.id" class="pointer-events-auto flex min-h-[52px] max-w-full items-center gap-3 rounded-[26px] bg-ink py-2 pl-2 pr-5 text-[15px] leading-[1.5] text-white shadow-xl">
          <span class="grid size-9 shrink-0 place-items-center rounded-full text-[18px]" :class="icons[t.type].class"><AppIcon :name="icons[t.type].name" /></span>
          <span>{{ t.message }}</span>
          <router-link v-if="t.to" :to="t.to" class="toast-action" @click="dismiss(t.id)">{{ t.action }}</router-link>
          <button v-else-if="t.action" type="button" class="toast-action" @click="run(t)">{{ t.action }}</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-action { flex-shrink: 0; margin: -4px -12px -4px 0; border-radius: 99px; background: rgb(255 255 255 / 0.14); padding: 8px 14px; font-weight: 600; transition: background-color 0.15s; }
.toast-action:hover { background: rgb(255 255 255 / 0.26); }
.toast-enter-active { transition: transform 0.45s var(--ease-spring), opacity 0.2s; }
.toast-leave-active, .toast-move { transition: all 0.28s var(--ease-out); }
.toast-enter-from { opacity: 0; transform: translateY(var(--from, -28px)) scale(0.86); }
.toast-leave-to { opacity: 0; transform: translateY(calc(var(--from, -28px) / 2)) scale(0.96); }
</style>
