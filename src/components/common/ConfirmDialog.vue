<script setup>
import CatArt from './CatArt.vue'
import ModalCard from './ModalCard.vue'

defineProps({
  title: { type: String, required: true },
  body: { type: String, default: '' },
  cancel: { type: String, default: '取消' },
  action: { type: String, default: '確定' },
  /* danger 用在刪除等無法復原的動作，warn 用在離開前的提醒 */
  tone: { type: String, default: 'danger' },
  /** 還不能按確定，例如正在處理，或密碼還沒填 */
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <ModalCard labelledby="confirm-title" width="max-w-[420px]" :layer="118" alert :closable="false" class="p-7 text-center sm:p-9" @close="emit('cancel')">
    <div class="relative mx-auto w-[136px]">
      <CatArt pose="please" />
      <span class="absolute -right-1 bottom-0 grid size-11 place-items-center rounded-full text-[22px] ring-4 ring-white" :class="tone === 'warn' ? 'bg-warn-soft text-warn' : 'bg-bad-soft text-bad'"><AppIcon name="warning-duotone" /></span>
    </div>
    <h2 id="confirm-title" class="mt-4 text-[22px] leading-[1.4] text-ink">{{ title }}</h2>
    <p class="mt-2 text-pretty text-[15px] leading-[1.7] text-body">{{ body }}</p>
    <slot />
    <div class="mt-7 grid grid-cols-2 gap-3 *:px-2!">
      <button type="button" data-autofocus class="btn btn-ghost" @click="emit('cancel')">{{ cancel }}</button>
      <button type="button" class="btn" :class="tone === 'warn' ? 'btn-primary' : 'btn-red'" :disabled="disabled" @click="emit('confirm')">{{ action }}</button>
    </div>
  </ModalCard>
</template>
