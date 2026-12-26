// @vitest-environment jsdom
import { beforeEach, expect, test } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth.js'
import { applyBackup, createBackup, readBackup, resetRecords, userStores } from '../src/stores/backup.js'
import { useLearningStore } from '../src/stores/learning.js'
import { useNotesStore } from '../src/stores/notes.js'
import { persistPlugin } from '../src/stores/persist.js'
import { useProfileStore } from '../src/stores/profile.js'
import { enterAccount } from '../src/stores/session.js'

function openPage() {
  const pinia = createPinia().use(persistPlugin)
  createApp({}).use(pinia)
  setActivePinia(pinia)
}
const everything = () => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(userStores()).map(([k, s]) => [k, s.$state]))))
const account = { name: '小凌', email: 'demo@example.com' }

/* 示範帳號有課程、筆記、訂單、課表，拿來當備份的內容 */
let file
beforeEach(() => {
  localStorage.clear()
  openPage()
  enterAccount('demo')
  useProfileStore().toggleFavorite(30)
  file = createBackup(account)
})
/* 換到另一個全新的帳號 */
async function newAccount() {
  enterAccount(await useAuthStore().register({ name: '小天', email: 'tian@example.com', password: 'learn-more-1' }))
}
const edited = (change) => { const data = JSON.parse(file); change(data); return JSON.stringify(data) }

test('備份還原到另一個帳號，重新整理後仍在，也能復原', async () => {
  const before = everything()
  await newAccount()
  expect(useLearningStore().enrolledIds).toEqual([])
  useNotesStore().add({ courseId: 1, lessonNo: 1, seconds: 3, text: '新帳號原本的筆記' })
  const own = everything()

  const undo = applyBackup(readBackup(file).state)
  expect(everything()).toEqual(before)
  openPage()
  expect(everything()).toEqual(before)

  undo()
  openPage()
  expect(everything()).toEqual(own)
})

test('清除學習紀錄也能復原；換成別的帳號之後，復原不會動到新帳號', async () => {
  const demo = everything()
  await newAccount()
  useNotesStore().add({ courseId: 1, lessonNo: 1, seconds: 3, text: '新帳號的筆記' })
  const own = everything()
  const undo = resetRecords()
  expect(useNotesStore().items).toEqual([])
  undo()
  expect(everything()).toEqual(own)

  enterAccount('demo')
  undo()
  expect(everything()).toEqual(demo)
})

test('不是備份的檔案不會被當成備份', () => {
  for (const text of ['', '你好', '[]', '{}', 'null', '{"learning":{}}', edited((d) => { d.exportedAt = '不是日期' })]) {
    expect(() => readBackup(text)).toThrow('這不是學易點的備份檔')
  }
})

test('內容對不上就整份不收，不會只還原一半', () => {
  const broken = [
    (d) => { d.learning.enrolledIds.push(9999) },
    (d) => { d.learning.enrolledIds = '1,2,3' },
    (d) => { d.notes.items[0].courseId = 9999 },
    (d) => { d.schedule.plan.blocks[0].courseId = 9999 },
    (d) => { delete d.schedule.plan.savedTimeSlots },
    (d) => { d.orders.list[0].items = null },
    (d) => { d.learning.assignments['1-5'].link = 'javascript:alert(1)' },
    (d) => { d.learning.assignments['1-5'].image = 'https://example.com/track.png' }
  ]
  const before = everything()
  for (const change of broken) expect(() => readBackup(edited(change)), change.toString()).toThrow('內容不完整')
  expect(everything()).toEqual(before)
})

test('舊版備份少了後來才有的欄位，用空白補上', () => {
  const { state } = readBackup(edited((d) => { delete d.profile.portfolio; delete d.rewards; delete d.learning.earlyCerts; d.cart = { items: [{ id: 3 }] } }))
  expect(state.profile.portfolio).toEqual({ intro: '', contact: '', hidden: [] })
  expect(state.rewards).toEqual({ unlockedAt: {}, usedBy: {} })
  expect(state.cart.ids).toEqual([3])
})
