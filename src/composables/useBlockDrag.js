import { onBeforeUnmount, ref } from 'vue'

/* 移動超過這個距離才算拖曳，手抖一下仍然是點擊 */
const THRESHOLD = 5
/* 靠近邊緣多少距離時自動捲動 */
const EDGE = 44

/* 放開後瀏覽器還會送出一次點擊，不能當成「打開這堂課」 */
function swallowClick() {
  const swallow = (e) => { e.stopPropagation(); e.preventDefault() }
  window.addEventListener('click', swallow, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', swallow, true))
}

/**
 * 用滑鼠或觸控筆拖曳課表上的方塊。手指要留給捲動頁面，所以觸控不拖曳，改用方塊上的「⋯」。
 * scroller  行事曆的捲動區 ref
 * locate    (block, { x, y, grabY }) → 目標時段；放不下的地方回傳 null
 * onDrop    (block, target) 放開時呼叫
 */
export function useBlockDrag({ scroller, locate, onDrop }) {
  /* { block, dx, dy, box, target }，沒有在拖曳時是 null；box 是方塊目前在畫面上的位置 */
  const drag = ref(null)
  let from = null
  let pointer = null
  let frame = 0

  function update() {
    drag.value = {
      block: from.block,
      dx: pointer.x - from.x,
      dy: pointer.y - from.y + (scroller.value.scrollTop - from.scrollTop) + (window.scrollY - from.scrollY),
      box: { left: pointer.x - from.grabX, top: pointer.y - from.grabY, height: from.height },
      target: locate(from.block, { ...pointer, grabY: from.grabY })
    }
  }

  function autoScroll() {
    const box = scroller.value.getBoundingClientRect()
    if (pointer.y > window.innerHeight - EDGE) window.scrollBy(0, 10)
    else if (pointer.y < 80 + EDGE) window.scrollBy(0, -10)
    if (pointer.y > box.bottom - EDGE) scroller.value.scrollTop += 8
    else if (pointer.y < box.top + 60 + EDGE) scroller.value.scrollTop -= 8
    update()
    frame = requestAnimationFrame(autoScroll)
  }

  function onMove(e) {
    pointer = { x: e.clientX, y: e.clientY }
    const started = Boolean(drag.value)
    if (!started && Math.hypot(pointer.x - from.x, pointer.y - from.y) < THRESHOLD) return
    e.preventDefault()
    update()
    if (!started) frame = requestAnimationFrame(autoScroll)
  }

  function onUp() {
    const dropped = drag.value
    if (dropped) swallowClick()
    stop()
    if (dropped?.target) onDrop(dropped.block, dropped.target)
  }

  /* Esc 取消：回到原位，之後放開滑鼠也不會打開課程 */
  function onKeydown(e) {
    if (e.key !== 'Escape' || !drag.value) return
    e.stopPropagation()
    window.addEventListener('pointerup', swallowClick, { once: true })
    stop()
  }

  function stop() {
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', stop)
    window.removeEventListener('keydown', onKeydown, true)
    drag.value = null
    from = null
  }

  function grab(e, block) {
    if (e.pointerType === 'touch' || e.button || from) return
    const rect = e.currentTarget.getBoundingClientRect()
    from = {
      block, x: e.clientX, y: e.clientY, scrollY: window.scrollY, scrollTop: scroller.value.scrollTop,
      grabX: e.clientX - rect.left, grabY: e.clientY - rect.top, height: rect.height
    }
    pointer = { x: e.clientX, y: e.clientY }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('keydown', onKeydown, true)
  }

  onBeforeUnmount(stop)
  return { drag, grab }
}
