<script setup>
import { ref } from 'vue'
import { useDialog } from '../../composables/useDialog.js'

defineProps({
  title: { type: String, required: true },
  body: { type: String, default: '' },
  action: { type: String, default: '確定' }
})
const emit = defineEmits(['confirm', 'cancel'])
const root = ref(null)
useDialog(root, () => emit('cancel'))
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[118] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" @mousedown.self="emit('cancel')">
      <div ref="root" role="alertdialog" aria-modal="true" :aria-label="title" class="w-full max-w-[400px] rounded-2xl bg-white p-6 shadow-2xl">
        <h3 class="text-[18px] font-bold text-[#111]">{{ title }}</h3>
        <p class="mt-2 text-[14px] leading-[22px] text-[#555]">{{ body }}</p>
        <div class="mt-6 flex justify-end gap-3">
          <button data-autofocus class="btn btn-ghost" @click="emit('cancel')">取消</button>
          <button class="btn !bg-[#C0392B]" @click="emit('confirm')">{{ action }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
