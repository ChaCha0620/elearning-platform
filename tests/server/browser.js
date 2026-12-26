import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { vi } from 'vitest'
import { persistPlugin } from '../../src/stores/persist.js'
import { useSyncStore } from '../../src/stores/sync.js'

const createStorage = (limit) => Object.defineProperties({}, {
  getItem: { value(k) { return Object.hasOwn(this, k) ? this[k] : null } },
  setItem: { value(k, v) { if (String(v).length > limit.max) throw new Error('QuotaExceededError'); this[k] = String(v) } },
  removeItem: { value(k) { delete this[k] } }
})

/**
 * 模擬一個瀏覽器：自己的 localStorage 與 Cookie，請求送到真的後端。
 * 前端程式用的是全域的 window 與 localStorage，所以一次只有一個瀏覽器在動作，換手時呼叫 use()。
 */
export function createBrowser(server, ip) {
  const limit = { max: Infinity }
  const storage = createStorage(limit)
  const device = server.device(ip)
  const browser = { storage, device, limit, online: true, requests: 0 }

  async function fetch(url, { method, body } = {}) {
    if (!browser.online) throw new TypeError('Failed to fetch')
    browser.requests++
    const { status, body: data } = await device.call(method, url.replace(/^\/api/, ''), body)
    return { ok: status < 400, status, json: async () => data }
  }

  /** 開一個分頁（或重新整理） */
  browser.open = () => {
    const tab = { window: new EventTarget(), document: Object.assign(new EventTarget(), { visibilityState: 'visible' }) }
    tab.use = () => {
      vi.stubGlobal('localStorage', storage)
      vi.stubGlobal('window', tab.window)
      vi.stubGlobal('document', tab.document)
      vi.stubGlobal('fetch', fetch)
      if (tab.pinia) setActivePinia(tab.pinia)
      return tab
    }
    tab.use()
    tab.pinia = createPinia().use(persistPlugin)
    createApp({}).use(tab.pinia)
    setActivePinia(tab.pinia)
    tab.sync = useSyncStore()
    tab.sync.start()
    /** 等到兩邊一致；回傳失敗的原因 */
    tab.settle = () => tab.use().sync.syncNow()
    return tab
  }
  return browser
}
