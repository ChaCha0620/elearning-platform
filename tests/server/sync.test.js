// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ACCOUNT_MAX, RECORD_MAX } from '../../src/utils/records.js'
import { at, startApp } from './helpers.js'

let server
beforeAll(async () => { server = await startApp() })
afterAll(() => server.db.close())

let people = 0
/* 同一個人的兩台裝置 */
async function twoDevices() {
  const email = `sync${++people}@example.com`
  const [laptop, phone] = [server.device(`10.2.${people}.1`), server.device(`10.2.${people}.2`)]
  const { body: { user } } = await laptop.register(email)
  await phone.post('/auth/login', { email, password: 'correct horse' })
  const send = (device) => async (since, ...changes) => (await device.post('/sync', { user: user.id, since, changes: changes.map(([key, base, data, when = at()]) => ({ key, base, data, at: when })) }))
  return { user, laptop: send(laptop), phone: send(phone) }
}

describe('同步', () => {
  it('一台寫、另一台收得到，而且只收有更新的', async () => {
    const { laptop, phone } = await twoDevices()
    expect((await laptop(0, ['cart.ids', 0, [5, 7]], ['profile.weeklyGoal', 0, 8])).body).toEqual({ rev: 2, saved: { 'cart.ids': 1, 'profile.weeklyGoal': 2 }, records: [], user: { id: expect.any(String), email: `sync${people}@example.com`, name: '小林', createdAt: expect.any(String) } })
    const first = (await phone(0)).body
    expect(first.rev).toBe(2)
    expect(first.records.map((r) => [r.key, r.data, r.rev])).toEqual([['cart.ids', [5, 7], 1], ['profile.weeklyGoal', 8, 2]])
    expect((await phone(2)).body.records).toEqual([])
    await laptop(2, ['cart.ids', 1, [5]])
    expect((await phone(2)).body.records.map((r) => [r.key, r.data])).toEqual([['cart.ids', [5]]])
  })

  it('根據舊版本改的不會寫進去，改把目前的內容傳回來', async () => {
    const { laptop, phone } = await twoDevices()
    await laptop(0, ['cart.ids', 0, [5]])
    await phone(0)
    await laptop(1, ['cart.ids', 1, [5, 7]])
    const { body } = await phone(1, ['cart.ids', 1, [5, 9]], ['cart.coupon', 0, '新手'])
    expect(body.saved).toEqual({ 'cart.coupon': 3 })
    expect(body.records.map((r) => [r.key, r.data, r.rev])).toEqual([['cart.ids', [5, 7], 2]])
    /* 合併之後再送一次就會成功 */
    expect((await phone(body.rev, ['cart.ids', 2, [5, 7, 9]])).body.saved).toEqual({ 'cart.ids': 4 })
    expect((await laptop(2)).body.records.map((r) => r.data)).toEqual(['新手', [5, 7, 9]])
  })

  it('版本對不上時，就算看過那個版本也會再傳一次', async () => {
    const { laptop } = await twoDevices()
    await laptop(0, ['cart.ids', 0, [5]])
    const { body } = await laptop(1, ['cart.ids', 0, [7]])
    expect(body.records.map((r) => r.data)).toEqual([[5]])
  })

  it('兩台同時送出不會互相蓋掉', async () => {
    const { laptop, phone } = await twoDevices()
    const replies = await Promise.all([laptop(0, ['cart.ids', 0, [1]]), phone(0, ['cart.ids', 0, [2]]), laptop(0, ['notes.items', 0, []]), phone(0, ['profile.tips', 0, ['drag']])])
    const wrote = replies.filter((r) => 'cart.ids' in r.body.saved)
    expect(wrote).toHaveLength(1)
    const all = (await laptop(0)).body
    expect(all.rev).toBe(3)
    expect(new Set(all.records.map((r) => r.rev)).size).toBe(3)
  })

  it('刪除會傳到其他裝置', async () => {
    const { laptop, phone } = await twoDevices()
    await laptop(0, ['learning.assignments/5-2', 0, { text: '作業', image: 'data:image/jpeg;base64,AA' }])
    await phone(0)
    await laptop(1, ['learning.assignments/5-2', 1, null])
    expect((await phone(1)).body.records.map((r) => [r.key, r.data])).toEqual([['learning.assignments/5-2', null]])
  })

  it('時鐘跑太快的裝置，時間以伺服器為準', async () => {
    const { laptop, phone } = await twoDevices()
    await laptop(0, ['cart.ids', 0, [5], at(60 * 24)])
    const [record] = (await phone(0)).body.records
    expect(Date.parse(record.at)).toBeLessThanOrEqual(Date.now())
  })

  it('表情符號、NUL 與被切斷的字元都存得進去', async () => {
    const { laptop, phone } = await twoDevices()
    const text = '學會了🎉\0'
    expect((await laptop(0, ['notes.items', 0, [{ id: 'n1', text }, { id: 'n2', text: '🎉'.slice(0, 1) }]])).status).toBe(200)
    expect((await phone(0)).body.records[0].data).toEqual([{ id: 'n1', text: '學會了🎉' }, { id: 'n2', text: '\ufffd' }])
  })

  it('看不到別人的資料', async () => {
    const mine = await twoDevices()
    const other = await twoDevices()
    await mine.laptop(0, ['notes.items', 0, [{ id: 'n1', text: '秘密' }]])
    expect((await other.laptop(0)).body).toMatchObject({ rev: 0, saved: {}, records: [] })
  })

  it('另一個分頁換了帳號時，舊分頁的紀錄不會寫進新帳號', async () => {
    const mine = await twoDevices()
    const shared = server.device('10.2.201.1')
    const { body: { user } } = await shared.register('shared@example.com')
    const { status, body } = await shared.post('/sync', { user: mine.user.id, since: 0, changes: [{ key: 'cart.ids', base: 0, at: at(), data: [5] }] })
    expect([status, body.error.code]).toEqual([409, 'other_account'])
    expect((await shared.post('/sync', { user: user.id, since: 0, changes: [] })).body.records).toEqual([])
  })

  it('沒有登入、不認得的名稱、重複的名稱都不收', async () => {
    const { user, laptop } = await twoDevices()
    expect((await server.device('10.2.200.1').post('/sync', { user: user.id, since: 0, changes: [] })).status).toBe(401)
    expect((await laptop(0, ['auth.accounts', 0, []])).status).toBe(400)
    expect((await laptop(0, ['cart.ids', 0, [1]], ['cart.ids', 0, [2]])).status).toBe(400)
    expect((await laptop(0, ['cart.ids', -1, [1]])).status).toBe(400)
    expect((await laptop(0)).body.rev).toBe(0)
  })

  it('單筆與整個帳號都有上限；超過時這一批全部不寫', async () => {
    const { laptop } = await twoDevices()
    const big = await laptop(0, ['cart.coupon', 0, 'ok'], ['learning.assignments/5-1', 0, { image: 'x'.repeat(RECORD_MAX) }])
    expect(big.body.error).toMatchObject({ code: 'too_large', key: 'learning.assignments/5-1' })
    expect((await laptop(0)).body.rev).toBe(0)
    await server.db.query(`insert into records (user_id, key, data, size, rev, edited_at) select id, 'learning.assignments/5-9', '{}', $1, 0, now() from users where email = $2`, [ACCOUNT_MAX, `sync${people}@example.com`])
    expect((await laptop(0, ['cart.coupon', 0, 'ok'])).body.error.code).toBe('full')
    expect((await laptop(0)).body.rev).toBe(0)
  })
})
