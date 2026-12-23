<script setup>
import { ref, watch } from 'vue'
import LessonRow from './LessonRow.vue'

const props = defineProps({
  title: { type: String, default: '' },
  meta: { type: String, default: '' },
  status: { type: String, default: 'locked' },
  lessons: { type: Array, default: () => [] },
  defaultOpen: { type: Boolean, default: false },
  owned: { type: Boolean, default: true },
  last: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'assignment'])

const isOpen = ref(props.defaultOpen)
watch(() => props.defaultOpen, (open) => { isOpen.value = open })
const statusText = { done: '已完成', current: '進行中', locked: '尚未開始' }
</script>

<template>
  <!-- 單元是大站，章節是小站；走過的線有顏色 -->
  <li class="unit" :class="[status, { last, ahead: owned && status === 'locked' }]">
    <button type="button" :aria-expanded="isOpen" class="flex w-full items-center gap-4 py-3 text-left" @click="isOpen = !isOpen">
      <span class="stop" aria-hidden="true"><i v-if="status === 'done'" class="fa-solid fa-check"></i></span>
      <span class="min-w-0 flex-1">
        <span class="block font-title text-lead font-bold">{{ title }}</span>
        <span class="block text-note text-ink-3">{{ meta }}<template v-if="owned">・{{ statusText[status] }}</template></span>
      </span>
      <i class="fa-solid fa-chevron-down text-note text-ink-2 transition-transform duration-150" :class="{ 'rotate-180': isOpen }"></i>
    </button>
    <ol v-show="isOpen" class="pb-4">
      <LessonRow v-for="(lesson, i) in lessons" :key="i" v-bind="lesson" @select="emit('select', $event)" @assignment="emit('assignment', $event)" />
    </ol>
  </li>
</template>

<style scoped>
.unit { --track: var(--line); position: relative; }
.unit.ahead { --track: var(--color-line-2); }
.unit::before { content: ''; position: absolute; left: 11px; top: 0; bottom: 0; width: 6px; background: var(--track); }
.unit:first-child::before { top: 36px; }
.unit.last::before { bottom: auto; height: 36px; }
.unit.last:has([aria-expanded='true'])::before { bottom: 40px; height: auto; }
.stop { position: relative; display: grid; flex-shrink: 0; place-items: center; width: 28px; height: 28px; border: 6px solid var(--track); border-radius: 50%; background: #fff; font-size: 13px; color: #fff; }
.done .stop { background: var(--track); }
.unit.current .stop { background: var(--color-sun); }
</style>
