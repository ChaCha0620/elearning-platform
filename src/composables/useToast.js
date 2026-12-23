import { ref } from 'vue'

const toasts = ref([])
let nextId = 1

function dismiss(id) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

/** toast('已儲存')；要能復原時：toast('已刪除', { action: '復原', onAction }) */
function toast(message, { type = 'success', action = '', onAction = null, duration = action ? 6000 : 2600 } = {}) {
  const id = nextId++
  toasts.value = [...toasts.value.slice(-2), { id, message, type, action, onAction }]
  setTimeout(() => dismiss(id), duration)
}

export const useToast = () => ({ toasts, toast, dismiss })
