<script setup>
import { ref } from 'vue'
import ModuleAccordion from './ModuleAccordion.vue'

defineProps({
  totalUnits: { type: Number, default: 0 },
  totalChapters: { type: Number, default: 0 },
  totalAssignments: { type: Number, default: 0 },
  modules: { type: Array, default: () => [] },
  owned: { type: Boolean, default: false }
})
const emit = defineEmits(['select', 'assignment'])
const allExpanded = ref(false)
</script>

<template>
  <section>
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="section-title">{{ totalUnits }} 個單元、{{ totalChapters }} 章、{{ totalAssignments }} 份作業</h2>
        <p class="text-ink-2">{{ owned ? '看完一章，下一章就會解鎖。' : '第一章可以免費試看，其餘購買後解鎖。' }}</p>
      </div>
      <button type="button" class="link shrink-0 py-1" @click="allExpanded = !allExpanded">{{ allExpanded ? '全部收起' : '全部展開' }}</button>
    </div>
    <ol class="mt-6">
      <ModuleAccordion v-for="(mod, i) in modules" :key="i" v-bind="mod" :last="i === modules.length - 1"
        :default-open="allExpanded || mod.defaultOpen" @select="emit('select', $event)" @assignment="emit('assignment', $event)" />
    </ol>
  </section>
</template>
