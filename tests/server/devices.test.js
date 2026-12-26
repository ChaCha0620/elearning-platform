// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { useToast } from '../../src/composables/useToast.js'
import { GUEST_ID, useAuthStore } from '../../src/stores/auth.js'
import { applyBackup, createBackup, readBackup, resetRecords } from '../../src/stores/backup.js'
import { useCartStore } from '../../src/stores/cart.js'
import { useLearningStore } from '../../src/stores/learning.js'
import { useNotesStore } from '../../src/stores/notes.js'
import { useOrdersStore } from '../../src/stores/orders.js'
import { useProfileStore } from '../../src/stores/profile.js'
import { useScheduleStore } from '../../src/stores/schedule.js'
import { deleteAccount, enterDemo, signIn, signOut, signUp } from '../../src/stores/session.js'
import { useSyncStore } from '../../src/stores/sync.js'
import { RECORD_MAX } from '../../src/utils/records.js'
import { createBrowser } from './browser.js'
import { startApp } from './helpers.js'

vi.mock('../../src/utils/features.js', () => ({ features: { accounts: true, mail: true, ai: false } }))

let server
beforeAll(async () => { server = await startApp() })
afterAll(() => server.db.close())
/* 同步的計時器不自己跑，由測試決定什麼時候同步 */
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

let people = 0
const password = 'correct horse'
/* 同一個人的筆電與手機，都登入了 */
async function pair() {
  const email = `device${++people}@example.com`
  const laptop = createBrowser(server, `10.4.${people}.1`)
  const phone = createBrowser(server, `10.4.${people}.2`)
  laptop.tab = laptop.open()
  await signUp({ name: '小林', email, password })
  await laptop.tab.settle()
  phone.tab = phone.open()
  await signIn({ email, password })
  await phone.tab.settle()
  return { email, laptop, phone }
}
const on = (browser, act) => { browser.tab.use(); return act() }
const settle = (...browsers) => browsers.reduce((before, b) => before.then(() => b.tab.settle()).then((error) => expect(error).toBeNull()), Promise.resolve())

describe('換裝置', () => {
  it('訪客時的選擇帶進新帳號；換一台登入，全部都在', async () => {
    const laptop = createBrowser(server, '10.5.1.1')
    laptop.tab = laptop.open()
    useCartStore().addToCart(3)
    useProfileStore().toggleFavorite(8)
    useProfileStore().quiz = { answers: { 0: 'tech' }, done: false }
    await signUp({ name: '小天', email: 'move@example.com', password })
    expect(useAuthStore().userName).toBe('小天')
    useOrdersStore().checkout()
    useLearningStore().completeLesson(3, 1)
    await laptop.tab.settle()

    const phone = createBrowser(server, '10.5.1.2')
    phone.tab = phone.open()
    await signIn({ email: 'move@example.com', password })
    /* 登入完成的那一刻紀錄就在，不用等 */
    expect(useLearningStore().enrolledIds).toEqual([3])
    expect(useLearningStore().isLessonDone(3, 1)).toBe(true)
    expect(useOrdersStore().list).toHaveLength(1)
    expect(useProfileStore().favorites).toEqual([8])
    expect(useProfileStore().quiz.answers[0]).toBe('tech')
    expect(useCartStore().ids).toEqual([])
  })

  it('手機上先逛再登入：原本的紀錄和剛才選的都在', async () => {
    const { email, laptop } = await pair()
    on(laptop, () => { useCartStore().addToCart(3); useProfileStore().toggleFavorite(8) })
    await settle(laptop)
    const tablet = createBrowser(server, '10.5.2.1')
    tablet.tab = tablet.open()
    useCartStore().addToCart(12)
    useProfileStore().toggleFavorite(20)
    await signIn({ email, password })
    expect(useCartStore().ids).toEqual([3, 12])
    expect(useProfileStore().favorites).toEqual([8, 20])
    await settle(tablet, laptop)
    expect(on(laptop, () => useCartStore().ids)).toEqual([3, 12])
  })

  it('還沒動過的設定不會蓋掉雲端的', async () => {
    const { laptop, phone } = await pair()
    on(laptop, () => useProfileStore().setWeeklyHours(12))
    await settle(laptop, phone)
    expect(on(phone, () => useProfileStore().weeklyGoal)).toBe(12)
    await settle(phone, laptop)
    expect(on(laptop, () => useProfileStore().weeklyGoal)).toBe(12)
  })
})

describe('兩台都改了', () => {
  it('離線時各做各的，連上後兩邊的都留下', async () => {
    const { laptop, phone } = await pair()
    on(laptop, () => useLearningStore().enroll([5, 7]))
    on(laptop, () => useNotesStore().add({ courseId: 5, lessonNo: 1, seconds: 3, text: '會被刪掉的筆記' }))
    await settle(laptop, phone)

    phone.online = false
    on(phone, () => {
      useLearningStore().completeLesson(5, 1)
      useNotesStore().remove(useNotesStore().items[0].id)
      useProfileStore().toggleFavorite(30)
    })
    expect((await phone.tab.settle()).code).toBe('offline')
    expect(phone.tab.sync.status).toBe('offline')
    expect(phone.tab.sync.waiting).toBeGreaterThan(0)
    on(laptop, () => {
      useLearningStore().completeLesson(5, 2)
      useLearningStore().completeLesson(7, 1)
      useNotesStore().add({ courseId: 7, lessonNo: 1, seconds: 9, text: '筆電寫的' })
      useProfileStore().toggleFavorite(31)
    })
    await settle(laptop)
    phone.online = true
    await settle(phone, laptop)

    for (const browser of [laptop, phone]) {
      browser.tab.use()
      expect(Object.keys(useLearningStore().completions[5])).toEqual(['1', '2'])
      expect(useLearningStore().isLessonDone(7, 1)).toBe(true)
      expect(useNotesStore().items.map((n) => n.text)).toEqual(['筆電寫的'])
      expect([...useProfileStore().favorites].sort()).toEqual([30, 31])
      expect(browser.tab.sync.status).toBe('synced')
      expect(browser.tab.sync.waiting).toBe(0)
    }
  })

  it('同一個設定改成不同的值，留比較晚改的那一個', async () => {
    const { laptop, phone } = await pair()
    phone.online = false
    on(phone, () => useProfileStore().setWeeklyHours(3))
    await phone.tab.settle()
    await new Promise((resolve) => setImmediate(resolve))
    on(laptop, () => useProfileStore().setWeeklyHours(9))
    await settle(laptop)
    phone.online = true
    await settle(phone, laptop)
    expect(on(phone, () => useProfileStore().weeklyGoal)).toBe(9)
    expect(on(laptop, () => useProfileStore().weeklyGoal)).toBe(9)
  })

  it('同一天在兩台各買一次，兩筆訂單都在', async () => {
    const { laptop, phone } = await pair()
    phone.online = false
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: Date.now() - 60_000 })
    on(phone, () => { useCartStore().addToCart(12); useOrdersStore().checkout() })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    on(laptop, () => { useCartStore().addToCart(3); useOrdersStore().checkout() })
    await settle(laptop)
    phone.online = true
    await settle(phone, laptop)
    for (const browser of [laptop, phone]) {
      browser.tab.use()
      expect(useOrdersStore().list.map((o) => o.items[0].id)).toEqual([3, 12])
      expect([...useLearningStore().enrolledIds].sort((a, b) => a - b)).toEqual([3, 12])
      expect(useCartStore().ids).toEqual([])
    }
  })

  it('課表、作業與退課都會同步；撤回的作業不會又跑回來', async () => {
    const { laptop, phone } = await pair()
    const image = `data:image/jpeg;base64,${'A'.repeat(50_000)}`
    on(laptop, () => {
      useLearningStore().enroll([5])
      useLearningStore().submitAssignment(5, 2, { text: '第一版', image })
      useLearningStore().submitAssignment(5, 3, { text: '另一份' })
      useScheduleStore().savePlan({ startDate: '2026-12-21', span: 1, courses: [{ id: 5, title: '' }], blocks: [], savedSelectedCourseIds: [5], savedBlockedSlots: [] })
    })
    await settle(laptop, phone)
    expect(on(phone, () => useLearningStore().assignments['5-2'].image)).toBe(image)
    expect(on(phone, () => useScheduleStore().plan.savedSelectedCourseIds)).toEqual([5])
    on(phone, () => useLearningStore().withdrawAssignment(5, 2))
    await settle(phone, laptop)
    expect(on(laptop, () => Object.keys(useLearningStore().assignments))).toEqual(['5-3'])
    await settle(laptop, phone)
    expect(on(phone, () => Object.keys(useLearningStore().assignments))).toEqual(['5-3'])
    on(phone, () => { useLearningStore().drop(5); useScheduleStore().clearPlan() })
    await settle(phone, laptop)
    expect(on(laptop, () => [useLearningStore().enrolledIds, useLearningStore().assignments, useScheduleStore().plan])).toEqual([[], {}, null])
  })
})

describe('這台裝置出狀況', () => {
  it('重新整理後，還沒傳上去的改動會接著傳', async () => {
    const { laptop, phone } = await pair()
    laptop.online = false
    on(laptop, () => useProfileStore().toggleFavorite(8))
    await laptop.tab.settle()
    laptop.tab = laptop.open()
    laptop.online = true
    await settle(laptop, phone)
    expect(on(phone, () => useProfileStore().favorites)).toEqual([8])
  })

  it('瀏覽器少了一部分資料時，不會當成刪除傳上去', async () => {
    const { laptop, phone } = await pair()
    on(laptop, () => { useLearningStore().enroll([5]); useLearningStore().completeLesson(5, 1) })
    await settle(laptop, phone)
    const id = on(laptop, () => useAuthStore().userId)
    laptop.storage.removeItem(`xueyidian:learning:${id}`)
    laptop.tab = laptop.open()
    expect(useLearningStore().enrolledIds).toEqual([])
    await settle(laptop, phone)
    for (const browser of [laptop, phone]) expect(on(browser, () => useLearningStore().isLessonDone(5, 1))).toBe(true)
  })

  it('瀏覽器空間滿了也不會弄丟雲端的紀錄', async () => {
    const { laptop, phone } = await pair()
    on(laptop, () => { useLearningStore().enroll([5]); useProfileStore().toggleFavorite(8) })
    await settle(laptop, phone)
    phone.limit.max = 2000
    on(laptop, () => useLearningStore().submitAssignment(5, 2, { text: '字'.repeat(3000) }))
    await settle(laptop, phone)
    on(phone, () => useProfileStore().toggleFavorite(9))
    await settle(phone)
    phone.tab = phone.open() // 重新整理：這台裝置上只剩舊的內容
    phone.limit.max = Infinity
    await settle(phone, laptop)
    for (const browser of [laptop, phone]) {
      expect(on(browser, () => useLearningStore().assignments['5-2']?.text.length)).toBe(3000)
      expect(on(browser, () => [...useProfileStore().favorites].sort())).toEqual([8, 9])
    }
  })

  it('圖片太大的作業留在這台裝置，其他的照常同步，也說得出原因', async () => {
    const { laptop, phone } = await pair()
    on(laptop, () => {
      useLearningStore().enroll([5])
      useLearningStore().submitAssignment(5, 2, { text: '太大', image: `data:image/png;base64,${'A'.repeat(RECORD_MAX)}` })
      useProfileStore().toggleFavorite(8)
    })
    await settle(laptop, phone)
    expect(laptop.tab.sync.status).toBe('problem')
    expect(laptop.tab.sync.problem).toBe('有一份作業的圖片太大，只存在這台裝置')
    expect(on(phone, () => useProfileStore().favorites)).toEqual([8])
    expect(on(phone, () => useLearningStore().assignments)).toEqual({})
  })

  it('雲端的資料庫重來過，會把這台裝置上的補回去', async () => {
    const { laptop } = await pair()
    on(laptop, () => { useLearningStore().enroll([5]); useProfileStore().toggleFavorite(8) })
    await settle(laptop)
    const id = on(laptop, () => useAuthStore().userId)
    await server.db.query('delete from records where user_id = $1', [id])
    await server.db.query('update users set revision = 0 where id = $1', [id])
    await settle(laptop)
    const keys = (await server.db.query('select key from records where user_id = $1 order by key', [id])).map((r) => r.key)
    expect(keys).toEqual(['learning.enrolledIds', 'profile.favorites'])
    expect(on(laptop, () => useProfileStore().favorites)).toEqual([8])
  })
})

describe('同一個瀏覽器開兩個分頁', () => {
  it('沒收到通知的舊分頁，不會把新分頁的改動蓋回去', async () => {
    const { laptop, phone } = await pair()
    const other = laptop.open()
    await other.settle()
    useProfileStore().toggleFavorite(8)
    await other.settle()
    /* 原本的分頁沒有收到 storage 事件，記憶體裡還是舊的 */
    expect(laptop.tab.use() && useProfileStore().favorites).toEqual([])
    await settle(laptop, phone)
    expect(on(laptop, () => useProfileStore().favorites)).toEqual([8])
    expect(on(phone, () => useProfileStore().favorites)).toEqual([8])
  })

  it('另一個分頁換了帳號，舊分頁不會寫到別人的帳號，並回到登出狀態', async () => {
    const { laptop } = await pair()
    const other = laptop.open()
    await other.settle()
    await signOut()
    await signUp({ name: '另一個人', email: `other${people}@example.com`, password })
    useProfileStore().toggleFavorite(20)
    await other.settle()
    on(laptop, () => useProfileStore().toggleFavorite(8))
    expect((await laptop.tab.settle()).code).toBe('other_account')
    expect(on(laptop, () => useAuthStore().userId)).toBe(GUEST_ID)
    const [row] = await server.db.query(`select r.data from records r join users u on u.id = r.user_id where u.email = $1 and r.key = 'profile.favorites'`, [`other${people}@example.com`])
    expect(row.data).toEqual([20])
  })
})

describe('登出與過期', () => {
  it('登出會先把改動傳完，再清掉這台裝置上的副本', async () => {
    const { email, laptop, phone } = await pair()
    laptop.tab.use()
    const id = useAuthStore().userId
    useProfileStore().toggleFavorite(8)
    await signOut()
    expect(useAuthStore().isLoggedIn).toBe(false)
    expect(Object.keys(laptop.storage).filter((k) => k.includes(id))).toEqual([])
    expect(useProfileStore().favorites).toEqual([])
    await settle(phone)
    expect(on(phone, () => useProfileStore().favorites)).toEqual([8])
    laptop.tab.use()
    await signIn({ email, password })
    expect(useProfileStore().favorites).toEqual([8])
  })

  it('沒有網路時不能登出，紀錄才不會漏掉', async () => {
    const { laptop } = await pair()
    laptop.online = false
    laptop.tab.use()
    await expect(signOut()).rejects.toThrow('目前連不上伺服器')
    expect(useAuthStore().isLoggedIn).toBe(true)
  })

  it('登入過期：回到訪客並說明，沒傳完的留著，重新登入後補上', async () => {
    const { email, laptop, phone } = await pair()
    await server.db.query('delete from sessions where user_id = $1', [on(laptop, () => useAuthStore().userId)])
    laptop.tab.use()
    useProfileStore().toggleFavorite(8)
    expect((await laptop.tab.settle()).status).toBe(401)
    expect(useAuthStore().isLoggedIn).toBe(false)
    expect(useProfileStore().favorites).toEqual([])
    expect(useToast().toasts.value.at(-1)).toMatchObject({ message: '登入已經過期，請重新登入', action: '登入' })
    await signIn({ email, password })
    expect(useProfileStore().favorites).toEqual([8])
    await settle(laptop)
    phone.tab.use()
    await signIn({ email, password })
    expect(useProfileStore().favorites).toEqual([8])
  })

  it('刪除帳號要密碼；刪完這台裝置與雲端都沒有了', async () => {
    const { email, laptop, phone } = await pair()
    laptop.tab.use()
    const id = useAuthStore().userId
    await expect(deleteAccount('wrong wrong')).rejects.toThrow('密碼不正確')
    expect(useAuthStore().isLoggedIn).toBe(true)
    await deleteAccount(password)
    expect(useAuthStore().isLoggedIn).toBe(false)
    expect(Object.keys(laptop.storage).filter((k) => k.includes(id))).toEqual([])
    expect((await phone.tab.settle()).status).toBe(401)
    await expect(signIn({ email, password })).rejects.toThrow('Email 或密碼不正確')
  })

  it('示範帳號與訪客不會連到後端', async () => {
    const browser = createBrowser(server, '10.6.1.1')
    browser.tab = browser.open()
    useProfileStore().toggleFavorite(8)
    await browser.tab.settle()
    enterDemo()
    useProfileStore().toggleFavorite(9)
    await browser.tab.settle()
    await signOut()
    expect(browser.requests).toBe(0)
    await signIn({ email: 'UIUX', password: '03' })
    expect(useAuthStore().isDemo).toBe(true)
    expect(browser.requests).toBe(0)
  })
})

describe('帳號設定', () => {
  it('改暱稱會出現在另一台；換密碼會登出另一台', async () => {
    const { laptop, phone } = await pair()
    laptop.tab.use()
    await useAuthStore().rename(' 阿凌 ')
    expect(useAuthStore().userName).toBe('阿凌')
    await settle(phone)
    expect(on(phone, () => useAuthStore().userName)).toBe('阿凌')
    laptop.tab.use()
    await expect(useAuthStore().changePassword('nope nope', 'battery staple')).rejects.toThrow('目前的密碼不正確')
    expect(await useAuthStore().changePassword(password, 'battery staple')).toBe(1)
    expect((await phone.tab.settle()).status).toBe(401)
    await settle(laptop)
  })

  it('還原備份與清除紀錄都會同步；復原也是', async () => {
    const { laptop, phone } = await pair()
    laptop.tab.use()
    useLearningStore().enroll([5])
    useProfileStore().toggleFavorite(8)
    const file = createBackup(useAuthStore().account)
    const undo = resetRecords()
    await settle(laptop, phone)
    expect(on(phone, () => useLearningStore().enrolledIds)).toEqual([])
    on(laptop, undo)
    await settle(laptop, phone)
    expect(on(phone, () => useLearningStore().enrolledIds)).toEqual([5])
    on(phone, () => { useLearningStore().enroll([7]); applyBackup(readBackup(file).state) })
    await settle(phone, laptop)
    expect(on(laptop, () => useLearningStore().enrolledIds)).toEqual([5])
  })
})

it('自己改動後過一下就會送出；只有播放位置在變時慢慢送；離開時馬上送', async () => {
  const laptop = createBrowser(server, '10.6.2.1')
  laptop.tab = laptop.open()
  await signUp({ name: '小林', email: 'timing@example.com', password })
  const flush = async () => { for (let i = 0; i < 200 && useSyncStore().status === 'busy'; i++) await new Promise((resolve) => setImmediate(resolve)) }
  await vi.advanceTimersByTimeAsync(2000)
  await flush()
  let before = laptop.requests
  useProfileStore().toggleFavorite(8)
  await vi.advanceTimersByTimeAsync(1400)
  expect(laptop.requests).toBe(before)
  await vi.advanceTimersByTimeAsync(200)
  await flush()
  expect(laptop.requests).toBe(before + 1)

  useLearningStore().enroll([5])
  await laptop.tab.settle()
  before = laptop.requests
  useLearningStore().savePosition(5, 1, 30)
  await vi.advanceTimersByTimeAsync(30_000)
  expect(laptop.requests).toBe(before)
  laptop.tab.document.visibilityState = 'hidden'
  laptop.tab.document.dispatchEvent(new Event('visibilitychange'))
  for (let i = 0; i < 2000 && useSyncStore().waiting; i++) await new Promise((resolve) => setImmediate(resolve))
  expect(laptop.requests).toBe(before + 1)

  const phone = createBrowser(server, '10.6.2.2')
  phone.tab = phone.open()
  await signIn({ email: 'timing@example.com', password })
  expect(useLearningStore().positions).toEqual({ '5-1': 30 })
  expect(useProfileStore().favorites).toEqual([8])
})
