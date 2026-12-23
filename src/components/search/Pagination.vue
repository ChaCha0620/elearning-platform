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
  <nav aria-label="分頁" class="flex items-center justify-center gap-1 sm:gap-2">
    <button type="button" class="btn btn-ghost" :disabled="currentPage === 1" @click="goTo(currentPage - 1)">上一頁</button>
    <button v-for="page in totalPages" :key="page" type="button" class="grid size-11 place-items-center max-sm:hidden rounded-lg font-bold tabular-nums"
      :class="page === currentPage ? 'bg-ink text-white' : 'hover:bg-paper'" :aria-current="page === currentPage ? 'page' : undefined" @click="goTo(page)">{{ page }}</button>
    <span class="px-3 tabular-nums sm:hidden">第 {{ currentPage }} / {{ totalPages }} 頁</span>
    <button type="button" class="btn btn-ghost" :disabled="currentPage === totalPages" @click="goTo(currentPage + 1)">下一頁</button>
  </nav>
</template>
