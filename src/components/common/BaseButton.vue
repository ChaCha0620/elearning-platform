<script setup>
/** 按鈕。樣式在 style.css 的 .btn：variant 是 primary／navy／green／ghost／soft／light，size 是 sm／md／lg */
defineProps({
  label: { type: String, default: '' },
  icon: { type: String, default: '' },
  variant: { type: String, default: 'primary' },
  size: { type: String, default: 'md' },
  full: { type: Boolean, default: false },
  type: { type: String, default: 'button' }
})
</script>

<template>
  <button :type="type" class="btn" :class="[`btn-${variant}`, `btn-${size}`, full && 'w-full']">
    <AppIcon v-if="icon" :name="icon" />
    <slot>{{ label }}</slot>
  </button>
</template>
