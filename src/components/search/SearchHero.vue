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
  <section>
    <button type="button" class="btn btn-ghost btn-sm" @click="emit('back')"><AppIcon name="caret-left" />返回大廳</button>
    <h1 class="page-title mt-5">{{ title }}</h1>
    <p role="status" class="page-desc">共找到 <b class="font-display text-[18px] font-normal text-ink">{{ totalCount }}</b> 門課程<span v-if="note">。{{ note }}</span></p>
  </section>
</template>
