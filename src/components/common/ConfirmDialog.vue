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
    <div class="overlay z-[118]" @mousedown.self="emit('cancel')">
      <div ref="root" role="alertdialog" aria-modal="true" :aria-label="title" class="dialog max-w-[420px] p-6">
        <h2 class="text-h3">{{ title }}</h2>
        <p class="mt-2 text-ui text-ink-2">{{ body }}</p>
        <div class="mt-6 flex justify-end gap-3">
          <button data-autofocus class="btn btn-ghost" @click="emit('cancel')">取消</button>
          <button class="btn !bg-bad hover:!bg-[#8f1b12]" @click="emit('confirm')">{{ action }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
