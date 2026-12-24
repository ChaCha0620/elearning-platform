<script setup>
const props = defineProps({
  currentPage: { type: Number, default: 1 },
  totalPages: { type: Number, default: 1 }
})
const emit = defineEmits(['update:currentPage'])

function goTo(page) {
  if (page < 1 || page > props.totalPages || page === props.currentPage) return
  emit('update:currentPage', page)
}
const edge = 'min-h-10 rounded-lg border border-[#E4E6EA] bg-white px-3 text-xs text-[#555] transition-all duration-200 enabled:hover:-translate-y-0.5 enabled:hover:bg-[#F8F9FA] enabled:hover:shadow-sm disabled:cursor-default disabled:opacity-50'
</script>

<template>
  <nav aria-label="分頁" class="flex flex-wrap items-center justify-center gap-2">
    <button type="button" :disabled="currentPage === 1" :class="edge" @click="goTo(currentPage - 1)">上一頁</button>
    <button v-for="page in totalPages" :key="page" type="button" :aria-label="`第 ${page} 頁`" :aria-current="page === currentPage ? 'page' : undefined"
      class="grid size-10 place-items-center rounded-lg border text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5"
      :class="page === currentPage ? 'border-[#1B3A5C] bg-[#1B3A5C] text-white shadow-md' : 'border-[#E4E6EA] bg-white text-[#555] hover:bg-[#F8F9FA]'"
      @click="goTo(page)">{{ page }}</button>
    <button type="button" :disabled="currentPage === totalPages" :class="edge" @click="goTo(currentPage + 1)">下一頁</button>
  </nav>
</template>
