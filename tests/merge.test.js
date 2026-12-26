import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { userStores } from '../src/stores/backup.js'
import { best, merge3, same } from '../src/utils/merge.js'
import { isRecordKey, mergeRecord, recordFields } from '../src/utils/records.js'

describe('same', () => {
  it('只比內容，不管物件欄位的順序', () => {
    expect(same({ a: 1, b: [1, { c: null }] }, { b: [1, { c: null }], a: 1 })).toBe(true)
    expect(same([1, 2], [2, 1])).toBe(false)
    expect(same({ a: 1 }, { a: 1, b: 2 })).toBe(false)
    expect(same({ a: 1 }, { b: 1 })).toBe(false)
    expect(same(null, {})).toBe(false)
    expect(same([], {})).toBe(false)
    expect(same('1', 1)).toBe(false)
  })
})

describe('三方合併', () => {
  it('只有一邊改過，就用那一邊', () => {
    expect(merge3(5, 5, 8)).toBe(8)
    expect(merge3(5, 3, 5)).toBe(3)
    expect(merge3([1], [1], [])).toEqual([])
    expect(merge3(null, { a: 1 }, null)).toEqual({ a: 1 })
  })

  it('兩邊改了不同的地方，兩邊都留', () => {
    expect(merge3({ 5: { 1: 'a' } }, { 5: { 1: 'a', 2: 'b' } }, { 5: { 1: 'a' }, 7: { 1: 'c' } })).toEqual({ 5: { 1: 'a', 2: 'b' }, 7: { 1: 'c' } })
  })

  it('清單當成集合：各自加的都在，任一邊拿掉的就不見', () => {
    expect(merge3([1, 2, 3], [1, 3, 9], [1, 2, 3, 4])).toEqual([1, 3, 4, 9])
    expect(merge3([1, 2], [], [1, 2, 3])).toEqual([3])
    expect(merge3(undefined, ['a'], ['b'])).toEqual(['b', 'a'])
  })

  it('有 id 的清單一筆一筆合併', () => {
    const base = [{ id: 'n1', text: '舊' }, { id: 'n2', text: '不變' }, { id: 'n3', text: '會被刪' }]
    const local = [{ id: 'n1', text: '改過' }, { id: 'n2', text: '不變' }, { id: 'n4', text: '這台新增' }]
    const remote = [...base, { id: 'n5', text: '那台新增' }]
    expect(merge3(base, local, remote)).toEqual([
      { id: 'n1', text: '改過' }, { id: 'n2', text: '不變' }, { id: 'n5', text: '那台新增' }, { id: 'n4', text: '這台新增' }
    ])
  })

  it('一邊刪除、一邊修改：留下修改的', () => {
    const base = [{ id: 'n1', text: '舊' }]
    expect(merge3(base, [], [{ id: 'n1', text: '改過' }])).toEqual([{ id: 'n1', text: '改過' }])
    expect(merge3(base, [{ id: 'n1', text: '改過' }], [])).toEqual([{ id: 'n1', text: '改過' }])
    expect(merge3({ a: 1 }, {}, { a: 2 })).toEqual({ a: 2 })
  })

  it('同一個值兩邊都改，留比較晚的', () => {
    expect(merge3(5, 3, 8, true)).toBe(3)
    expect(merge3(5, 3, 8, false)).toBe(8)
    expect(merge3({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 3, b: 5 }, false)).toEqual({ a: 3, b: 5 })
  })

  it('成績取最好的，日期取最早的', () => {
    expect(best(60, 100)).toBe(100)
    expect(best('2026-12-02', '2026-12-01')).toBe('2026-12-01')
    expect(best(null, '2026-12-01')).toBe('2026-12-01')
  })
})

describe('帳號資料的切法', () => {
  setActivePinia(createPinia())
  const stores = userStores()

  it('每個 store 的每個欄位都有列到，新增欄位時不會漏掉', () => {
    expect(Object.keys(recordFields).sort()).toEqual(Object.keys(stores).sort())
    for (const [id, fields] of Object.entries(recordFields)) expect(fields.toSorted(), id).toEqual(Object.keys(stores[id].$state).sort())
  })

  it('只認得列出來的名稱', () => {
    expect(isRecordKey('learning.completions')).toBe(true)
    expect(isRecordKey('learning.assignments/5-2')).toBe(true)
    for (const key of ['learning.assignments', 'learning.assignments/9999-1', 'learning.assignments/5', 'auth.accounts', 'learning', '__proto__', 'learning.assignments/5-2/x']) expect(isRecordKey(key), key).toBe(false)
  })

  it('同一章兩台都上完，記第一次；測驗記最好的一次', () => {
    expect(mergeRecord('learning.completions', { 5: {} }, { 5: { 1: '2026-12-03' } }, { 5: { 1: '2026-12-01', 2: '2026-12-02' } }, true)).toEqual({ 5: { 1: '2026-12-01', 2: '2026-12-02' } })
    expect(mergeRecord('learning.quizzes', {}, { 5: { score: 5, total: 5, passedAt: '2026-12-09' } }, { 5: { score: 3, total: 5, passedAt: null } }, false)).toEqual({ 5: { score: 5, total: 5, passedAt: '2026-12-09' } })
  })

  it('課表與選課條件整份換，不會混在一起', () => {
    const local = { domains: ['frontendDev'], level: null }
    const remote = { domains: ['uiuxDesign'], level: null, hours: 3 }
    expect(mergeRecord('profile.prefs', null, local, remote, true)).toEqual(local)
    expect(mergeRecord('profile.prefs', null, local, remote, false)).toEqual(remote)
    expect(mergeRecord('schedule.plan', { blocks: [1] }, { blocks: [2] }, { blocks: [3] }, false)).toEqual({ blocks: [3] })
  })

  it('兩台各買一次，訂單都在，新的排前面', () => {
    const old = { id: 'XY1', createdAt: '2026-12-01' }
    const a = { id: 'XY2', createdAt: '2026-12-03' }
    const b = { id: 'XY3', createdAt: '2026-12-05' }
    expect(mergeRecord('orders.list', [old], [a, old], [b, old], true).map((o) => o.id)).toEqual(['XY3', 'XY2', 'XY1'])
  })
})
