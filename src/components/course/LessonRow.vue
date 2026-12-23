<script setup>
defineProps({
  no: { type: Number, default: 0 },
  title: { type: String, default: '' },
  duration: { type: String, default: '' },
  status: { type: String, default: 'locked' },
  isCurrent: { type: Boolean, default: false },
  isAssignment: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'assignment'])
</script>

<template>
  <li class="flex items-center gap-4">
    <span class="dot" :class="[status, { task: isAssignment }]" aria-hidden="true"></span>
    <button v-if="isAssignment" type="button" class="row hover:bg-paper" @click="emit('assignment', no)">
      <span class="min-w-0 flex-1"><b>{{ title }}</b><span class="block text-note text-ink-3">{{ duration }}</span></span>
      <span class="shrink-0" :class="status === 'done' ? 'font-bold text-ok' : 'link'">{{ status === 'done' ? '已繳交' : '繳交作業' }}</span>
    </button>
    <button v-else type="button" :disabled="status === 'locked'" :title="status === 'locked' ? '尚未解鎖' : ''" class="row"
      :class="[status === 'locked' ? 'text-ink-3' : 'hover:bg-paper', isCurrent && 'bg-sun-soft font-bold']" @click="emit('select', no)">
      <span class="min-w-0 flex-1">{{ title }}</span>
      <b v-if="status === 'preview'" class="shrink-0">免費試看</b>
      <b v-else-if="isCurrent" class="shrink-0">上到這裡</b>
      <span v-else-if="status === 'done'" class="sr-only">已完成</span>
      <i v-else class="fa-solid fa-lock shrink-0 text-note" role="img" aria-label="尚未解鎖"></i>
      <span class="w-12 shrink-0 text-right text-note font-normal tabular-nums text-ink-3">{{ duration }}</span>
    </button>
  </li>
</template>

<style scoped>
.row { display: flex; min-width: 0; flex: 1; align-items: center; gap: 12px; min-height: 48px; border-radius: 8px; padding: 6px 12px; margin-left: -4px; text-align: left; transition: background-color .15s; }
.row:disabled { cursor: not-allowed; }
.dot { position: relative; flex-shrink: 0; width: 14px; height: 14px; margin: 0 7px; border: 3px solid var(--track); border-radius: 50%; background: #fff; }
.dot.done { background: var(--track); }
.dot.current { background: var(--color-sun); }
.dot.locked { border-color: var(--color-line-2); }
.dot.task { border-radius: 3px; }
.dot.task.current { background: #fff; }
</style>
