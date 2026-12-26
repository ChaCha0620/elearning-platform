import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'
import { api } from '../utils/api.js'
import { features } from '../utils/features.js'

const TIMEOUT = 60_000
/* 內容還在變的時候先等一下，停下來才送 */
const SETTLE = 700

/* 問過的內容 → 回答，換頁回來不用再等；失敗的會拿掉，才能再試一次 */
const asked = new Map()
function ask(kind, key, body) {
  if (!asked.has(key)) {
    asked.set(key, api(`/ai/${kind}`, { method: 'POST', body, timeout: TIMEOUT }).catch((error) => {
      asked.delete(key)
      throw error
    }))
  }
  return asked.get(key)
}

/**
 * 請 AI 把規則算好的結果寫成說明（server/ai/）。分數與推薦都不會變，寫不出來時畫面仍然有規則的文字。
 *
 * payload 是回傳送出內容的函式；內容變了，text 就清掉。auto 會自動寫，否則等使用者按 write()。
 * 回傳 { on, status, text, error, write }：
 *   on      這一版有沒有開 AI
 *   status  idle 還沒寫／writing 正在寫／done 寫好了／failed 失敗，原因在 error（ApiError）
 *   text    寫好的內容，欄位見 server/ai/tasks.js
 */
export function useAiText(kind, payload, { auto = false } = {}) {
  const status = ref('idle')
  const text = shallowRef(null)
  const error = shallowRef(null)
  const key = computed(() => (features.ai ? `${kind} ${JSON.stringify(payload())}` : ''))
  let timer = 0

  async function write() {
    clearTimeout(timer)
    const mine = key.value
    status.value = 'writing'
    error.value = null
    try {
      const answer = await ask(kind, mine, payload())
      if (key.value === mine) [status.value, text.value] = ['done', answer]
    } catch (reason) {
      if (key.value === mine) [status.value, error.value] = ['failed', reason]
    }
  }

  watch(key, (now, before) => {
    clearTimeout(timer)
    text.value = null
    error.value = null
    status.value = 'idle'
    if (!now) return
    if (asked.has(now)) write()
    else if (auto) {
      status.value = 'writing'
      timer = setTimeout(write, before ? SETTLE : 0)
    }
  }, { immediate: true })
  onBeforeUnmount(() => clearTimeout(timer))

  return reactive({ on: features.ai, status, text, error, write })
}
