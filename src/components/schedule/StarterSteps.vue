<script setup>
import { computed } from 'vue'
import CatArt from '../common/CatArt.vue'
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
  <div class="grid w-full max-w-[660px] items-center rounded-[28px] bg-white p-4 shadow-lg sm:grid-cols-[210px_minmax(0,1fr)] sm:gap-6 sm:p-7">
    <CatArt pose="plan" class="mx-auto mb-3 w-[128px] sm:w-full" />
    <div>
      <h3 class="text-[21px] text-ink max-sm:text-center">三步排出你的課表</h3>
      <ol class="relative mt-4">
        <li v-for="(s, i) in steps" :key="s.title" class="relative pb-2 last:pb-0">
          <span v-if="i < 2" class="absolute left-[27px] top-9 h-full w-1.5" :class="s.done ? 'bg-ok' : 'bg-track'"></span>
          <component :is="s.done ? 'div' : s.to ? 'router-link' : 'button'" v-bind="s.done ? {} : s.to ? { to: s.to } : { type: 'button', disabled: !waiting }"
            class="group relative flex min-h-[60px] w-full items-center gap-3 rounded-[18px] px-3 py-2 text-left transition-colors disabled:cursor-not-allowed"
            :class="s.done ? '' : i === current ? 'bg-navy text-white hover:bg-navy-deep' : 'enabled:hover:bg-page [a]:hover:bg-page'"
            @click="!s.done && !s.to && emit('plan')">
            <span class="grid size-9 shrink-0 place-items-center rounded-full font-display text-[16px]" :class="s.done ? 'bg-ok text-white' : i === current ? 'bg-white text-ink' : 'bg-white text-body ring-[3px] ring-inset ring-track'"><AppIcon v-if="s.done" name="check" /><template v-else>{{ i + 1 }}</template></span>
            <span class="min-w-0 flex-1">
              <b class="block font-display text-[16px] font-normal leading-[1.4]" :class="s.done ? 'text-ok' : i !== current && 'text-ink'">{{ s.title }}<span v-if="s.done" class="sr-only">（已完成）</span></b>
              <span class="block text-[14px] leading-[1.45]" :class="i === current && !s.done ? 'text-white' : 'text-mute'">{{ s.note }}</span>
            </span>
            <AppIcon v-if="i === current" name="arrow-right" class="mr-1 transition-transform duration-300 group-hover:translate-x-1" />
          </component>
        </li>
      </ol>
    </div>
  </div>
</template>
