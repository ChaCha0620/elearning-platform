// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter, createWebHashHistory } from 'vue-router'
import { useToast } from '../src/composables/useToast.js'
import { installStaleTab } from '../src/utils/staleTab.js'

/* 和 Vite 一樣：找不到檔案時先發出事件，再讓載入失敗 */
const fail = () => window.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
const missing = () => {
  fail()
  return Promise.reject(new Error('Failed to fetch dynamically imported module'))
}
const page = { template: '<div />' }
const newRouter = () => createRouter({ history: createWebHashHistory(), routes: [{ path: '/', component: page }, { path: '/here', component: page }, { path: '/gone', component: missing }] })
const { toasts, dismissGroup } = useToast()
const messages = () => toasts.value.filter((t) => t.group === 'load')

/* 監聽器掛在 window 上，全部測試共用同一個 router */
const reload = vi.fn()
const router = newRouter()
router.onError(() => {})
installStaleTab(router, reload)
const go = (path) => router.push(path).catch(() => {})

describe('網站更新後還開著的舊分頁', () => {
  beforeEach(async () => {
    sessionStorage.clear()
    vi.restoreAllMocks()
    reload.mockClear()
    dismissGroup('load')
    await go('/')
    await go('/here')
    expect(location.hash).toBe('#/here')
  })

  it('換頁時找不到舊檔案：載入新版，並停在要去的那一頁', async () => {
    await go('/gone?from=menu')
    expect(reload).toHaveBeenCalledTimes(1)
    expect(location.hash).toBe('#/gone?from=menu')
    expect(messages()).toHaveLength(0)
  })

  it('剛載入過還是失敗：改用提示，按了才再載入一次', async () => {
    await go('/gone')
    await go('/here')
    await go('/gone')
    expect(reload).toHaveBeenCalledTimes(1)
    expect(messages()).toHaveLength(1)
    messages()[0].onAction()
    expect(reload).toHaveBeenCalledTimes(2)
    expect(location.hash).toBe('#/gone')
  })

  it('沒有網路時只提示，不重新載入', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await go('/gone')
    expect(reload).not.toHaveBeenCalled()
    expect(messages()[0].message).toContain('沒有網路')
    expect(location.hash).toBe('#/here')
  })

  it('開視窗時找不到：留在目前這一頁，載入後說明一次', () => {
    fail()
    expect(reload).toHaveBeenCalledTimes(1)
    expect(location.hash).toBe('#/here')
    expect(messages()).toHaveLength(0)
    installStaleTab(newRouter(), reload)
    expect(messages().map((t) => t.message)).toEqual(['頁面已更新成最新版本'])
    dismissGroup('load')
    installStaleTab(newRouter(), reload)
    expect(messages()).toHaveLength(0)
  })
})
