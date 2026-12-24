<script setup>
defineProps({
  title: { type: String, required: true },
  totalCount: { type: Number, default: 0 },
  /* 結果和輸入的字不完全一樣時的說明 */
  note: { type: String, default: '' }
})
const emit = defineEmits(['back'])
</script>

<template>
  <section class="space-y-4">
    <button type="button" @click="emit('back')"
      class="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-[13px] text-xs font-medium text-[#555] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8F9FA] hover:shadow-sm active:translate-y-0">
      <i class="fa-solid fa-chevron-left text-[10px]"></i>返回大廳
    </button>
    <div>
      <h1 class="text-[20px] font-bold tracking-[-0.32px] text-[#111]">{{ title }}</h1>
      <p role="status" class="mt-1 text-[13px] leading-[19.5px] text-[#666]">共找到 <span class="font-bold text-[#1B3A5C]">{{ totalCount }}</span> 門課程<span v-if="note">。{{ note }}</span></p>
    </div>
  </section>
</template>
