<script setup>
const props = defineProps({
  currentPage: {
    type: Number,
    default: 1
  },
  totalPages: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['update:currentPage'])

function goTo(page) {
  if (page < 1 || page > props.totalPages || page === props.currentPage) return
  emit('update:currentPage', page)
}
</script>

<template>
  <nav aria-label="分頁" class="flex items-center justify-center gap-2">
    <button type="button"
      class="rounded-lg border border-[#E4E6EA] bg-white px-4 py-2.5 text-[13px] text-[#555555] disabled:opacity-40 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8F9FA] hover:shadow-sm"
      :disabled="currentPage === 1" @click="goTo(currentPage - 1)">
      上一頁
    </button>

    <button v-for="page in totalPages" :key="page" type="button"
      class="grid size-10 place-items-center rounded-lg border text-[13px] font-semibold transition-all duration-200 hover:-translate-y-0.5"
      :class="page === currentPage ? 'border-[#3672B5] bg-[#3672B5] text-white shadow-md' : 'border-[#E4E6EA] bg-white text-[#555555] hover:bg-[#F8F9FA]'"
      :aria-current="page === currentPage ? 'page' : undefined" @click="goTo(page)">
      {{ page }}
    </button>

    <button type="button"
      class="rounded-lg border border-[#E4E6EA] bg-white px-4 py-2.5 text-[13px] text-[#555555] disabled:opacity-40 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8F9FA] hover:shadow-sm"
      :disabled="currentPage === totalPages" @click="goTo(currentPage + 1)">
      下一頁
    </button>
  </nav>
</template>
