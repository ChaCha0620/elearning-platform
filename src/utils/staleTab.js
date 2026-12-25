import { useToast } from '../composables/useToast.js'

/*
 * 網站更新後，更新前就開著的分頁會找不到舊的程式檔，點連結或按鈕都沒有反應。
 * 這時直接載入新版，並停在原本要去的那一頁；如果是開視窗，載入後說明頁面為什麼閃了一下。
 * 剛載入過還是找不到，多半是網路的問題：改成提示，不會一直重新載入。
 */
const KEY = 'xueyidian:reloaded'
const AGAIN = 30_000

/* 瀏覽器不讓存資料時當作剛載入過，由使用者自己按 */
function last() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) ?? { at: 0 } } catch { return { at: Date.now() } }
}
function remember(value) {
  try { sessionStorage.setItem(KEY, JSON.stringify(value)) } catch { /* 存不了就不記 */ }
}

export function installStaleTab(router, reload = () => location.reload()) {
  const { toast } = useToast()
  const notify = (message, options) => toast(message, { type: 'error', group: 'load', duration: 6000, ...options })

  let target = null
  const clear = () => { target = null }
  router.beforeEach((to) => { target = to })
  router.afterEach(clear)
  router.onError(clear)

  const { at, explain } = last()
  if (explain) {
    remember({ at })
    notify('頁面已更新成最新版本', { type: 'info' })
  }

  window.addEventListener('vite:preloadError', () => {
    const href = target && router.resolve(target).href
    const refresh = () => {
      remember({ at: Date.now(), explain: !href })
      if (href && href !== location.hash) history.pushState(null, '', href)
      reload()
    }
    if (navigator.onLine === false) notify('目前沒有網路，連上之後再試一次')
    else if (Date.now() - last().at < AGAIN) notify('載入失敗，請再試一次', { action: '重新整理', onAction: refresh })
    else refresh()
  })
}
