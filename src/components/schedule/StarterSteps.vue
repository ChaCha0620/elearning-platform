<script setup>
import { computed } from 'vue'
import { useDirection } from '../../composables/useDirection.js'
import { useLearningStore } from '../../stores/learning.js'

/** 還沒有課表時，行事曆中間的起步清單：找到方向 → 選課 → 排進行事曆 */
const emit = defineEmits(['plan'])
const learning = useLearningStore()
const { decided, domain } = useDirection()

const waiting = computed(() => learning.enrolledCourses.filter((c) => c.status !== 'completed').length)
const steps = computed(() => [
  { done: decided.value, title: '找到方向', note: decided.value ? domain.value.label : '回答 8 題，比對六個領域', to: { name: 'home', query: { quiz: 1 } } },
  { done: waiting.value > 0, title: waiting.value ? '選好課程' : learning.enrolledIds.length ? '選下一門課' : '選第一門課', note: waiting.value ? `${waiting.value} 門課還沒上完` : '照適配度挑，第一章免費試看', to: { name: 'search', query: decided.value ? { domain: domain.value.name } : { by: 'match' } } },
  { done: false, title: '排進行事曆', note: '勾出有空的時間，系統幫你排' }
])
/* 有課就能排，不用先做測驗 */
const current = computed(() => (waiting.value ? 2 : decided.value ? 1 : 0))
</script>

<template>
  <div class="w-full max-w-[400px] rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_8px_30px_rgba(27,58,92,0.08)] md:p-6">
    <h3 class="text-[16px] font-extrabold text-[#111]">三步排出你的課表</h3>
    <ol class="mt-3 space-y-2">
      <li v-for="(s, i) in steps" :key="s.title">
        <component :is="s.done ? 'div' : s.to ? 'router-link' : 'button'" v-bind="s.done ? {} : s.to ? { to: s.to } : { type: 'button', disabled: !waiting }"
          class="flex min-h-14 w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left transition-colors disabled:cursor-not-allowed"
          :class="s.done ? 'border-[#D4EFE1] bg-[#F3FAF6]' : i === current ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white hover:bg-[#14304D]' : 'border-[#E4E6EA] enabled:hover:border-[#1B3A5C]/40'"
          @click="!s.done && !s.to && emit('plan')">
          <span class="grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold" :class="s.done ? 'bg-[#1A5C3A] text-white' : i === current ? 'bg-white text-[#1B3A5C]' : 'bg-[#EEF2F7] text-[#1B3A5C]'"><i v-if="s.done" class="fa-solid fa-check text-[11px]"></i><template v-else>{{ i + 1 }}</template></span>
          <span class="min-w-0 flex-1">
            <b class="block text-[14px]" :class="s.done && 'text-[#1A5C3A]'">{{ s.title }}<span v-if="s.done" class="sr-only">（已完成）</span></b>
            <span class="block text-[12px]" :class="i === current && !s.done ? 'text-white/80' : 'text-[#666]'">{{ s.note }}</span>
          </span>
          <i v-if="i === current" class="fa-solid fa-chevron-right text-[11px]"></i>
        </component>
      </li>
    </ol>
  </div>
</template>
