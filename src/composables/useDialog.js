import { onBeforeUnmount, watch } from 'vue'
import { focusOn } from '../utils/focus.js'

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])'
const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'

/* 可能同時開兩層（測驗上面再開登入），只有最上層回應鍵盤 */
const stack = []

function onKeydown(e) {
  const top = stack.at(-1)
  if (!top || e.isComposing) return
  if (e.key === 'Escape') {
    e.preventDefault()
    top.close()
  } else if (e.key === 'Tab') {
    const items = [...top.el.querySelectorAll(FOCUSABLE)].filter(visible)
    if (!items.length) return e.preventDefault()
    const inside = top.el.contains(document.activeElement) && document.activeElement !== top.el
    const edge = e.shiftKey ? items[0] : items.at(-1)
    if (inside && document.activeElement !== edge) return
    e.preventDefault()
    ;(e.shiftKey ? items.at(-1) : items[0]).focus()
  }
}

/** 瀏覽器的上一頁：關掉最上層的視窗並回傳 true；沒有視窗，或開關就在網址裡時回傳 false */
export function closeTopDialog() {
  const top = stack.at(-1)
  if (!top || top.inUrl) return false
  top.close()
  return true
}

/**
 * 視窗的共同行為：焦點移進視窗並留在裡面、Esc 關閉、背後的頁面不跟著捲動、關閉後焦點回到原處；
 * 打開它的按鈕已經不在了（例如刪掉的筆記），就放在最近還在的那一層，從旁邊接著走。
 * root 是視窗最外層元素的 ref；視窗內可用 data-autofocus 指定一開始的焦點。
 * inUrl 表示開關寫在網址裡（例如 ?quiz=1），按上一頁本來就會關。
 */
export function useDialog(root, close, { inUrl = false } = {}) {
  let entry = null
  let opener = document.activeElement
  let trail = []

  function leave() {
    if (!entry) return
    stack.splice(stack.indexOf(entry), 1)
    entry = null
    if (!stack.length) {
      document.removeEventListener('keydown', onKeydown)
      document.documentElement.classList.remove('has-dialog')
    }
    focusOn(trail.find((el) => el.isConnected))
  }

  watch(root, (el) => {
    if (!el) return leave()
    if (entry) { entry.el = el; return }
    if (document.activeElement !== document.body && !el.contains(document.activeElement)) opener = document.activeElement
    trail = []
    for (let at = opener; at && at !== document.body && at.id !== 'app'; at = at.parentElement) trail.push(at)
    if (!stack.length) {
      const html = document.documentElement
      html.style.setProperty('--scrollbar', `${window.innerWidth - html.clientWidth}px`)
      document.addEventListener('keydown', onKeydown)
      html.classList.add('has-dialog')
    }
    entry = { el, close, inUrl }
    stack.push(entry)
    if (el.contains(document.activeElement)) return
    focusOn(el.querySelector('[data-autofocus]') || el)
  }, { flush: 'post' })

  onBeforeUnmount(leave)
}
