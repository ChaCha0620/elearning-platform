<script setup>
import { ref } from 'vue'
import { useDialog } from '../../composables/useDialog.js'

defineProps({
  title: { type: String, required: true },
  body: { type: String, default: '' },
  cancel: { type: String, default: '取消' },
  action: { type: String, default: '確定' },
  /* danger 用在刪除等無法復原的動作，warn 用在離開前的提醒 */
  tone: { type: String, default: 'danger' }
})
const emit = defineEmits(['confirm', 'cancel'])
const root = ref(null)
useDialog(root, () => emit('cancel'))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[118] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" @mousedown.self="emit('cancel')">
      <div ref="root" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" class="w-full max-w-[400px] rounded-2xl bg-white p-6 shadow-2xl outline-none sm:p-8">
        <div class="grid size-12 place-items-center rounded-full" :class="tone === 'warn' ? 'bg-[#FFF3E0] text-[#B45309]' : 'bg-[#FEF2F2] text-[#C0392B]'"><i class="fa-solid fa-triangle-exclamation text-[20px]"></i></div>
        <h2 id="confirm-title" class="mt-4 text-[18px] font-bold text-[#111]">{{ title }}</h2>
        <p class="mt-2 text-[14px] leading-[22px] text-[#555]">{{ body }}</p>
        <div class="mt-6 flex gap-3">
          <button type="button" data-autofocus class="min-h-11 flex-1 rounded-xl border border-[#D9DDE4] px-4 text-[14px] font-medium text-[#555] transition-all hover:bg-[#F8F9FA]" @click="emit('cancel')">{{ cancel }}</button>
          <button type="button" class="min-h-11 flex-1 rounded-xl px-4 text-[14px] font-semibold text-white transition-all" :class="tone === 'warn' ? 'bg-[#1B3A5C] hover:bg-[#14304d]' : 'bg-[#C0392B] hover:bg-[#A93226]'" @click="emit('confirm')">{{ action }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
