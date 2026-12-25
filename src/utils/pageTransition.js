/**
 * 換頁轉場（View Transition）。瀏覽器不支援或使用者關閉動畫時，直接換頁。
 *   一般換頁      新頁面從點擊的位置擴散開來
 *   課程卡 → 課程頁  封面放大成課程頁的主圖，其餘淡入
 *   學習中心的分頁  快速淡入，不搶戲
 */
import { nextTick } from 'vue'
import { calm } from './motion.js'

let point = null
if (typeof document !== 'undefined') {
  addEventListener('pointerdown', (e) => { point = { x: e.clientX, y: e.clientY, at: performance.now() } }, { capture: true, passive: true })
}

export const canTransition = () => typeof document !== 'undefined' && Boolean(document.startViewTransition) && !calm()

/* 封面的名稱同一時間只能有一個，換頁時才加上去 */
const COVER = 'course-cover'
let cover = null
/** 課程卡被點擊時記下它的封面 */
export function rememberCover(el) {
  cover = el
}

function kindOf(to, from) {
  if (!from.matched.length || document.visibilityState !== 'visible') return null
  if (to.matched[0]?.path === from.matched[0]?.path && to.name !== 'courseDetail') return to.name === from.name ? null : 'fade'
  return to.name === 'courseDetail' && cover?.isConnected ? 'cover' : 'reveal'
}

/** 掛到路由上：新頁面的程式都載入好、準備換畫面時才開始 */
export function installPageTransition(router) {
  let finish = null

  router.beforeResolve((to, from) => {
    const kind = canTransition() ? kindOf(to, from) : null
    if (!kind) { cover = null; return true }
    const root = document.documentElement
    const { innerWidth: w, innerHeight: h } = window
    /* 鍵盤操作沒有座標，從畫面上方中間開始 */
    const { x, y } = point && performance.now() - point.at < 1200 ? point : { x: w / 2, y: 0 }
    root.style.setProperty('--vt-x', `${x}px`)
    root.style.setProperty('--vt-y', `${y}px`)
    root.style.setProperty('--vt-r', `${Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)))}px`)
    const name = kind === 'reveal' ? 'vt-reveal' : 'vt-fade'
    root.classList.add(name)
    const from_ = cover
    if (kind === 'cover') from_.style.viewTransitionName = COVER

    return new Promise((resolve) => {
      const done = new Promise((r) => { finish = r })
      const transition = document.startViewTransition(async () => {
        resolve(true)
        await done
        await nextTick()
        if (kind === 'cover') {
          from_.style.viewTransitionName = ''
          document.querySelector('[data-cover]')?.style.setProperty('view-transition-name', COVER)
        }
      })
      transition.finished.catch(() => {}).finally(() => {
        root.classList.remove(name)
        document.querySelector('[data-cover]')?.style.removeProperty('view-transition-name')
        cover = null
      })
      /* 連續點擊會取消前一次的轉場，畫面照樣更新 */
      transition.ready.catch(() => {})
    })
  })

  const end = () => { finish?.(); finish = null }
  router.afterEach(end)
  router.onError(end)
}
