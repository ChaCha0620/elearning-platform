<script setup>
import { ref } from 'vue'
import ModuleAccordion from './ModuleAccordion.vue'

defineProps({
  totalUnits: { type: Number, default: 5 },
  totalChapters: { type: Number, default: 28 },
  totalAssignments: { type: Number, default: 3 },
  modules: { type: Array, default: () => [] },
  owned: { type: Boolean, default: false }
})

const emit = defineEmits(['select', 'assignment'])

const allExpanded = ref(false)

function toggleAll() {
  allExpanded.value = !allExpanded.value
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <!-- Section header -->
    <div class="flex items-center justify-between">
      <div class="flex flex-col gap-[3px]">
        <h2 class="text-[17px] font-extrabold tracking-[-0.425px] text-[#111]">{{ totalUnits }} 個單元、{{ totalChapters }} 章、{{ totalAssignments }} 份作業</h2>
        <p class="text-[13px] text-[#555]">
          {{ owned ? '看完一章，下一章就會解鎖。' : '第一章可以免費試看，其餘購買後解鎖。' }}
        </p>
      </div>
      <button @click="toggleAll"
        class="rounded-lg border border-[#E5E7EB] px-4 py-[7px] text-[12px] font-medium text-[#444] transition-all duration-200 hover:bg-[#F5F6F8] hover:shadow-sm">
        {{ allExpanded ? '全部收起' : '全部展開' }}
      </button>
    </div>

    <!-- Modules list -->
    <div class="flex flex-col gap-3">
      <ModuleAccordion v-for="(mod, i) in modules" :key="i" v-bind="mod"
        :default-open="allExpanded || mod.defaultOpen" @select="emit('select', $event)"
        @assignment="emit('assignment', $event)" />
    </div>


  </section>
</template>
