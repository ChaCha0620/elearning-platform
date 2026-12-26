import { ref } from 'vue'
import { useToast } from './useToast.js'

/**
 * 會連到後端的動作：進行中 busy 是 true，不能重複按；失敗時用提示說明原因，或交給 onError。
 * run 回傳有沒有成功。
 */
export function useBusy() {
  const { toast } = useToast()
  const busy = ref(false)
  const explain = (error) => toast(error.message, { type: 'error', duration: 5000 })

  async function run(work, onError = explain) {
    if (busy.value) return false
    busy.value = true
    try {
      await work()
      return true
    } catch (error) {
      onError(error)
      return false
    } finally {
      busy.value = false
    }
  }
  return { busy, run }
}
