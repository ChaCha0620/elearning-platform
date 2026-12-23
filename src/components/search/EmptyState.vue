<script setup>
const emit = defineEmits(['reset', 'search'])
const suggestions = ['React', 'Python', 'Figma', '品牌', 'css']
</script>

<template>
  <section class="grid min-h-64 place-items-center rounded-[14px] border border-dashed border-[#D9DDE4] bg-white p-6">
    <div class="text-center">
      <p class="text-lg font-bold text-[#1B3A5C]">目前沒有符合條件的課程</p>
      <p class="mt-1 text-sm text-[#666]">試試這些關鍵字，或清除篩選條件</p>
      <div class="mt-4 flex flex-wrap justify-center gap-2">
        <button v-for="s in suggestions" :key="s" class="rounded-full bg-[#EEF2F7] px-4 py-1.5 text-[13px] font-semibold text-[#1B3A5C] hover:bg-[#DDE6F0]" @click="emit('search', s)">{{ s }}</button>
      </div>
      <button class="btn btn-ghost mt-5" @click="emit('reset')">清除條件，回到課程大廳</button>
    </div>
  </section>
</template>
