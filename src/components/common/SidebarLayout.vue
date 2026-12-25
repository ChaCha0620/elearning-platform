<script setup>
/** 左邊是側欄、右邊是內容的頁面；側欄會跟著停在畫面上，窄螢幕時排到內容上方 */
defineProps({ label: { type: String, required: true } })
</script>

<template>
  <div class="mx-auto w-full max-w-[1408px] px-4 pt-24 md:px-6 lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
    <aside :aria-label="label" class="lg:sticky lg:top-24 lg:max-h-[calc(100vh-112px)] lg:self-start lg:overflow-y-auto lg:rounded-[24px] lg:bg-white lg:shadow-sm lg:[scrollbar-width:thin]"><slot name="side" /></aside>
    <main class="min-w-0 max-lg:mt-5"><slot /></main>
  </div>
</template>
