// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getSeedQuestions } from '../../src/data/courseExtras.js'
import { getCourse } from '../../src/data/courses.js'
import { clearDeleted } from '../../server/community.js'
import { at, startApp } from './helpers.js'

let server
beforeAll(async () => { server = await startApp() })
afterAll(() => server.db.close())

const COURSE = 5
let people = 0
/* 買了課、上完 share 成的人 */
async function student(name, share = 0) {
  const device = server.device(`10.3.${++people}.1`)
  const { body: { user } } = await device.register(`talk${people}@example.com`, name)
  const lessons = Math.round(getCourse(COURSE).lessonCount * share)
  await device.post('/sync', { user: user.id, since: 0, changes: [
    { key: 'learning.enrolledIds', base: 0, at: at(), data: [COURSE] },
    { key: 'learning.completions', base: 0, at: at(), data: { [COURSE]: Object.fromEntries(Array.from({ length: lessons }, (_, i) => [i + 1, at()])) } }
  ] })
  return device
}
const talk = async (device) => (await device.get(`/community/courses/${COURSE}`)).body

describe('討論區', () => {
  it('提問、回覆、按有幫助，所有人都看得到', async () => {
    const [ling, tian, guest] = [await student('小凌'), await student('小天'), server.device('10.3.250.1')]
    const { body: { id } } = await ling.post(`/community/courses/${COURSE}/questions`, { text: ' 為什麼要用 key？ ', lessonNo: 2 })
    await tian.post(`/community/questions/${id}/replies`, { text: '讓 React 認得是哪一筆' })
    await tian.put(`/community/questions/${id}/vote`, { on: true })
    await tian.put(`/community/questions/${id}/vote`, { on: true })
    const seen = await talk(guest)
    expect(seen.questions).toEqual([{ id, author: '小凌', text: '為什麼要用 key？', createdAt: expect.any(String), mine: false, removable: false, lessonNo: 2 }])
    expect(seen.replies).toMatchObject([{ questionId: id, author: '小天', text: '讓 React 認得是哪一筆', mine: false }])
    expect(seen.votes).toEqual({ [id]: { total: 1, voted: false } })
    expect((await talk(ling)).questions[0]).toMatchObject({ mine: true, removable: true })
    expect((await talk(tian)).votes[id]).toEqual({ total: 1, voted: true })
    expect(JSON.stringify(seen)).not.toContain('@example.com')
    await tian.put(`/community/questions/${id}/vote`, { on: false })
    expect((await talk(tian)).votes).toEqual({})
  })

  it('改了暱稱，之前的發言跟著改', async () => {
    const ling = await student('舊名字')
    await ling.post(`/community/courses/${COURSE}/questions`, { text: '改名測試' })
    await ling.patch('/auth/me', { name: '新名字' })
    expect((await talk(ling)).questions[0].author).toBe('新名字')
  })

  it('示範問題也能回覆與按有幫助；不存在的問題不行', async () => {
    const tian = await student('小天')
    const [seed] = getSeedQuestions(COURSE)
    expect((await tian.post(`/community/questions/${seed.id}/replies`, { text: '我也遇到了' })).status).toBe(201)
    expect((await tian.put(`/community/questions/${seed.id}/vote`, { on: true })).status).toBe(200)
    const seen = await talk(tian)
    expect(seen.replies.some((r) => r.questionId === seed.id)).toBe(true)
    expect(seen.votes[seed.id]).toEqual({ total: 1, voted: true })
    expect((await tian.post('/community/questions/s5-999/replies', { text: '?' })).status).toBe(404)
    expect((await tian.put('/community/questions/nope/vote', { on: true })).status).toBe(404)
  })

  it('刪除自己的問題可以復原；別人的刪不掉，管理員可以', async () => {
    const [ling, tian] = [await student('小凌'), await student('小天')]
    const { body: { id } } = await ling.post(`/community/courses/${COURSE}/questions`, { text: '要刪的問題' })
    const ids = async (device) => (await talk(device)).questions.map((q) => q.id)
    expect((await tian.del(`/community/questions/${id}`)).status).toBe(404)
    expect((await ling.del(`/community/questions/${id}`)).status).toBe(200)
    expect(await ids(ling)).not.toContain(id)
    expect((await tian.post(`/community/questions/${id}/replies`, { text: '還在嗎' })).status).toBe(404)
    expect((await ling.post(`/community/questions/${id}/restore`)).status).toBe(200)
    expect(await ids(ling)).toContain(id)
    await server.db.query(`update users set role = 'admin' where name = '小天'`)
    expect((await talk(tian)).questions.find((q) => q.id === id)).toMatchObject({ mine: false, removable: true })
    expect((await tian.del(`/community/questions/${id}`)).status).toBe(200)
    expect(await ids(ling)).not.toContain(id)
    await server.db.query(`update users set role = 'user'`)
  })

  it('管理員刪掉的內容，作者不能自己復原，管理員可以', async () => {
    const [ling, tian] = [await student('小凌'), await student('小天')]
    await server.db.query(`update users set role = 'admin' where name = '小天'`)
    const { body: { id } } = await ling.post(`/community/courses/${COURSE}/questions`, { text: '不恰當的問題' })
    const ids = async () => (await talk(ling)).questions.map((q) => q.id)
    expect((await tian.del(`/community/questions/${id}`)).status).toBe(200)
    expect((await ling.post(`/community/questions/${id}/restore`)).status).toBe(404)
    expect(await ids()).not.toContain(id)
    expect((await tian.post(`/community/questions/${id}/restore`)).status).toBe(200)
    expect(await ids()).toContain(id)
    /* 復原之後作者自己刪的，還是可以自己復原 */
    expect((await ling.del(`/community/questions/${id}`)).status).toBe(200)
    expect((await ling.post(`/community/questions/${id}/restore`)).status).toBe(200)
    await server.db.query(`update users set role = 'user'`)
  })

  it('問題刪掉後，底下的回覆也不再送出；復原問題就跟著回來', async () => {
    const [ling, tian] = [await student('小凌'), await student('小天')]
    const { body: { id } } = await ling.post(`/community/courses/${COURSE}/questions`, { text: '會被刪掉的問題' })
    await tian.post(`/community/questions/${id}/replies`, { text: '底下的回覆' })
    const texts = async () => (await talk(tian)).replies.map((r) => r.text)
    expect(await texts()).toContain('底下的回覆')
    await ling.del(`/community/questions/${id}`)
    expect(await texts()).not.toContain('底下的回覆')
    await ling.post(`/community/questions/${id}/restore`)
    expect(await texts()).toContain('底下的回覆')
  })

  it('過了一小時才真的清掉，連同底下的回覆與票', async () => {
    const ling = await student('小凌')
    const { body: { id } } = await ling.post(`/community/courses/${COURSE}/questions`, { text: '會被清掉' })
    await ling.post(`/community/questions/${id}/replies`, { text: '回覆' })
    await ling.put(`/community/questions/${id}/vote`, { on: true })
    await ling.del(`/community/questions/${id}`)
    const left = async () => (await server.db.query('select (select count(*) from questions where id = $1)::int as q, (select count(*) from replies where question_id = $1)::int as r, (select count(*) from votes where question_id = $1)::int as v', [id]))[0]
    await clearDeleted(server.db.query)
    expect(await left()).toEqual({ q: 1, r: 1, v: 1 })
    await server.db.query(`update questions set deleted_at = now() - interval '61 minutes' where id = $1`, [id])
    expect((await ling.post(`/community/questions/${id}/restore`)).status).toBe(404)
    await clearDeleted(server.db.query)
    expect(await left()).toEqual({ q: 0, r: 0, v: 0 })
  })

  it('沒登入、沒買課、空白、太長、太頻繁都不能發問', async () => {
    const outsider = server.device('10.3.251.1')
    const path = `/community/courses/${COURSE}/questions`
    expect((await outsider.post(path, { text: '你好' })).status).toBe(401)
    await outsider.register('outsider@example.com')
    expect((await outsider.post(path, { text: '你好' })).body.error.message).toBe('加入課程後就能提問')
    const ling = await student('小凌')
    expect((await ling.post(path, { text: '  ' })).body.error.message).toBe('請輸入內容')
    expect((await ling.post(path, { text: '字'.repeat(501) })).body.error.message).toBe('最多 500 個字')
    expect((await ling.post(path, { text: '你好', lessonNo: 9999 })).status).toBe(400)
    expect((await ling.post('/community/courses/9999/questions', { text: '你好' })).status).toBe(404)
    for (let i = 0; i < 30; i++) expect((await ling.post(path, { text: `第 ${i} 題` })).status).toBe(201)
    expect((await ling.post(path, { text: '再一題' })).status).toBe(429)
  })
})

describe('評價', () => {
  it('進度到兩成才能評，每人一則，再送一次是更新', async () => {
    const [early, done] = [await student('剛開始', 0.1), await student('上了一半', 0.5)]
    const path = `/community/courses/${COURSE}/review`
    expect((await early.put(path, { stars: 5, text: '' })).body.error.code).toBe('not_yet')
    expect((await done.put(path, { stars: 4, text: '範例很清楚' })).status).toBe(200)
    expect((await done.put(path, { stars: 5, text: ' 改成五星 ' })).status).toBe(200)
    const { reviews } = await talk(done)
    expect(reviews).toEqual([{ id: expect.any(String), author: '上了一半', stars: 5, text: '改成五星', createdAt: expect.any(String), mine: true, removable: true }])
    expect((await done.put(path, { stars: 6, text: '' })).status).toBe(400)
    await done.del(`/community/reviews/${reviews[0].id}`)
    expect((await talk(done)).reviews).toEqual([])
    await done.put(path, { stars: 3, text: '再寫一次' })
    expect((await talk(done)).reviews.map((r) => r.stars)).toEqual([3])
  })
})
