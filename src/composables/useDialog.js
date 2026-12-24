import { onBeforeUnmount, watch } from 'vue'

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
 * 視窗的共同行為：焦點移進視窗並留在裡面、Esc 關閉、背後的頁面不跟著捲動、關閉後焦點回到原處。
 * root 是視窗最外層元素的 ref；視窗內可用 data-autofocus 指定一開始的焦點。
 * inUrl 表示開關寫在網址裡（例如 ?quiz=1），按上一頁本來就會關。
 */
export function useDialog(root, close, { inUrl = false } = {}) {
  let entry = null
  let opener = document.activeElement

  function leave() {
    if (!entry) return
    stack.splice(stack.indexOf(entry), 1)
    entry = null
    if (!stack.length) {
      document.removeEventListener('keydown', onKeydown)
      document.documentElement.classList.remove('has-dialog')
    }
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
  }

  watch(root, (el) => {
    if (!el) return leave()
    if (entry) { entry.el = el; return }
    if (document.activeElement !== document.body && !el.contains(document.activeElement)) opener = document.activeElement
    if (!stack.length) {
      const html = document.documentElement
      html.style.setProperty('--scrollbar', `${window.innerWidth - html.clientWidth}px`)
      document.addEventListener('keydown', onKeydown)
      html.classList.add('has-dialog')
    }
    entry = { el, close, inUrl }
    stack.push(entry)
    if (el.contains(document.activeElement)) return
    const target = el.querySelector('[data-autofocus]') || el
    if (target === el) el.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }, { flush: 'post' })

  onBeforeUnmount(leave)
}
