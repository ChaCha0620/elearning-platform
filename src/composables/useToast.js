import { ref } from 'vue'

const toasts = ref([])
let nextId = 1

function dismiss(id) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

/** 收掉同一組的提示：例如又改了一次課表，前一則「復原」就不再適用 */
function dismissGroup(group) {
  toasts.value = toasts.value.filter((t) => t.group !== group)
}

/**
 * toast('已儲存')；要能復原時：toast('已刪除', { action: '復原', onAction })；要帶去別頁時用 to，到了那一頁就收起來
 * 同一個 group 只留最新一則
 */
function toast(message, { type = 'success', action = '', onAction = null, to = null, group = '', duration = action ? 6000 : 2600 } = {}) {
  const id = nextId++
  if (group) dismissGroup(group)
  toasts.value = [...toasts.value.slice(-2), { id, message, type, action, onAction, to, group }]
  setTimeout(() => dismiss(id), duration)
}

export const useToast = () => ({ toasts, toast, dismiss, dismissGroup })
