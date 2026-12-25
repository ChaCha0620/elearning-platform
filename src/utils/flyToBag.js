import { calm } from './motion.js'

/** 加入購物車時，封面縮小飛進頁首的購物袋；關閉動畫的人不會看到 */
export function flyToBag(el) {
  const bag = document.querySelector('[data-bag]')
  if (!el || !bag || calm()) return
  const from = el.getBoundingClientRect()
  const to = bag.getBoundingClientRect()
  const copy = el.cloneNode(true)
  Object.assign(copy.style, { position: 'fixed', zIndex: 130, left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: '18px', overflow: 'hidden', pointerEvents: 'none' })
  copy.setAttribute('aria-hidden', 'true')
  document.body.append(copy)
  const dx = to.left + to.width / 2 - from.left - from.width / 2
  const dy = to.top + to.height / 2 - from.top - from.height / 2
  copy.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 60}px) scale(0.5) rotate(-6deg)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.08) rotate(8deg)`, opacity: 0.6 }
  ], { duration: 620, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }).finished.finally(() => {
    copy.remove()
    bag.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3) rotate(-10deg)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' })
  })
}
