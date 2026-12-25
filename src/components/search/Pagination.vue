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
</script>

<!-- 桌機列出全部頁碼；手機放不下，改成選單跳頁 -->
<template>
  <nav aria-label="分頁" class="flex items-center justify-center gap-2 md:flex-wrap">
    <button type="button" :disabled="currentPage === 1" class="btn btn-ghost btn-sm" @click="goTo(currentPage - 1)">上一頁</button>
    <label class="flex items-center gap-2 px-1 text-[14px] text-body md:hidden">
      第<select :value="currentPage" aria-label="跳到第幾頁" class="field !w-auto !py-1.5" @change="goTo(Number($event.target.value))">
        <option v-for="page in totalPages" :key="page" :value="page">{{ page }}</option>
      </select>頁，共 {{ totalPages }} 頁
    </label>
    <button v-for="page in totalPages" :key="page" type="button" :aria-label="`第 ${page} 頁`" :aria-current="page === currentPage ? 'page' : undefined"
      class="grid size-10 place-items-center rounded-full font-display text-[15px] transition-colors duration-200 max-md:hidden" :class="page === currentPage ? 'bg-brand text-white' : 'text-body hover:bg-white hover:text-ink'"
      @click="goTo(page)">{{ page }}</button>
    <button type="button" :disabled="currentPage === totalPages" class="btn btn-ghost btn-sm" @click="goTo(currentPage + 1)">下一頁</button>
  </nav>
</template>
