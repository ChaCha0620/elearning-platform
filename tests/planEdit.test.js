import { describe, expect, it } from 'vitest'
import { getLessons } from '../src/data/curriculum.js'
import { blockStart, finishOf, getAhead, getMissed } from '../src/utils/agenda.js'
import { emptyWeek, makePlan, planCourses, replan, studyOrder } from '../src/utils/coursePlan.js'
import { checkMove, moveBlock, postponeBlock, sameSlot } from '../src/utils/planEdit.js'
import { overlaps } from '../src/utils/scheduler.js'

const MONDAY = new Date(2026, 5, 1)
const NOW = new Date(2026, 5, 1, 9)
const nobody = () => false
const doneUntil = (limits) => (id, no) => no <= (limits[id] || 0)

/* 每週一、三 19–21 點，先上課程 1 再上課程 2 */
function plan({ courseIds = [1, 2], span = 1, isDone = nobody, now = NOW } = {}) {
  const availability = emptyWeek()
  for (const d of [0, 2]) for (const h of [19, 20]) availability[d][h] = true
  const settings = { startDate: MONDAY, span, courseIds, availability, blocked: [] }
  return makePlan({ ...settings, blocks: planCourses({ ...settings, isDone, now }).blocks }, { isDone, now })
}
const slot = (weekOffset, dayIdx, startHour) => ({ weekOffset, dayIdx, startHour })
const find = (p, s) => p.blocks.find((b) => sameSlot(b, s))
const lessonsOf = (p, id) => p.blocks.filter((b) => b.courseId === id).flatMap((b) => b.lessonNos)

/* 不管怎麼挪：章節不漏不重複、同一門課照順序、時段不重疊、依時間排好 */
function expectSound(p, isDone = nobody) {
  for (const { id } of p.courses) {
    expect(lessonsOf(p, id)).toEqual(getLessons(id).map((l) => l.no).filter((no) => !isDone(id, no)))
  }
  p.blocks.forEach((a, i) => p.blocks.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)))
  const times = p.blocks.map((b) => blockStart(p, b).getTime())
  expect(times).toEqual([...times].sort((a, b) => a - b))
}

describe('挪動一格', () => {
  it('挪到空的時間：只有這一格換位置，章節仍照順序，時間文字跟著改', () => {
    const before = plan()
    const next = moveBlock(before, find(before, slot(0, 0, 20)), slot(0, 4, 21.5), { isDone: nobody, now: NOW })
    expectSound(next)
    expect(find(next, slot(0, 0, 20))).toBeUndefined()
    expect(find(next, slot(0, 4, 21.5))).toMatchObject({ courseId: 1, timeRange: '21:30–22:30', pinned: true })
    /* 原本排在後面的格子都沒有動 */
    const others = (p) => p.blocks.filter((b) => ![slot(0, 0, 20), slot(0, 4, 21.5)].some((s) => sameSlot(b, s))).map((b) => [b.courseId, b.weekOffset, b.dayIdx, b.startHour])
    expect(others(next)).toEqual(others(before))
    expect(before.blocks.some((b) => b.pinned)).toBe(false)
  })

  it('挪到別門課的時間會互換，同一門課不用換', () => {
    const before = plan()
    const first = before.blocks[0]
    const other = before.blocks.find((b) => b.courseId === 2)
    expect(checkMove(before, first, other, NOW).swap.courseId).toBe(2)
    const next = moveBlock(before, first, other, { isDone: nobody, now: NOW })
    expectSound(next)
    expect(find(next, first).courseId).toBe(2)
    expect(find(next, other).courseId).toBe(1)
    expect(checkMove(before, first, before.blocks[1], NOW)).toMatchObject({ ok: false })
  })

  it('凌晨也能排；不能挪到過去、跨過午夜，或跨到兩堂課', () => {
    const p = plan()
    const [first] = p.blocks
    expect(checkMove(p, first, slot(0, 0, 8), NOW).reason).toContain('已經過了')
    expect(checkMove(p, first, slot(0, 4, 23.5), NOW).reason).toContain('最晚 23:00')
    expect(checkMove(p, first, slot(0, 4, 0), NOW)).toEqual({ ok: true })
    expect(checkMove(p, first, slot(0, 2, 19.5), NOW).reason).toContain('跨到兩堂課')
    expect(checkMove(p, first, slot(0, 4, 23), NOW)).toEqual({ ok: true })
  })

  it('錯過的那一格可以改到之後，但不能跟別門課互換', () => {
    const p = plan()
    const tuesday = new Date(2026, 5, 2, 9)
    const other = p.blocks.find((b) => b.courseId === 2)
    expect(checkMove(p, p.blocks[0], other, tuesday).reason).toContain('已經有')
    const next = moveBlock(p, p.blocks[0], slot(0, 5, 10), { isDone: nobody, now: tuesday })
    expectSound(next)
    const missed = (plan) => getMissed(plan, { isOwned: () => true, isLessonDone: nobody }, tuesday).length
    expect([missed(p), missed(next)]).toEqual([2, 1])
  })

  it('重新排課時，挪過的位置與空出來的時段都照舊', () => {
    const before = plan()
    const next = moveBlock(before, find(before, slot(0, 0, 20)), slot(0, 4, 21.5), { isDone: nobody, now: NOW })
    const again = replan(next, { isDone: nobody, now: NOW })
    expect(again.blocks).toEqual(next.blocks)
    /* 再挪回去就和沒有動過一樣 */
    const back = moveBlock(next, find(next, slot(0, 4, 21.5)), slot(0, 0, 20), { isDone: nobody, now: NOW })
    expect(back.blocks.map(({ pinned, ...b }) => b)).toEqual(before.blocks)
    expect(back.savedBlockedSlots.some((s) => sameSlot(s, slot(0, 0, 20)))).toBe(false)
  })
})

describe('這次沒空，往後順延', () => {
  it('後面的依序往後一格，最後多出一格', () => {
    const before = plan()
    const next = postponeBlock(before, before.blocks[0], { isDone: nobody, now: NOW })
    expectSound(next)
    expect(find(next, before.blocks[0])).toBeUndefined()
    expect(next.blocks).toHaveLength(before.blocks.length)
    expect(next.blocks[0]).toMatchObject({ ...slot(0, 0, 20), lessonNos: before.blocks[0].lessonNos })
    expect(blockStart(next, next.blocks.at(-1)) > blockStart(before, before.blocks.at(-1))).toBe(true)
    /* 和重新排課的結果一致 */
    expect(replan(next, { isDone: nobody, now: NOW }).blocks).toEqual(next.blocks)
  })

  it('自己挪過的那一格不會被擠走', () => {
    let p = plan()
    const other = p.blocks.find((b) => b.courseId === 2)
    p = moveBlock(p, other, slot(0, 4, 20), { isDone: nobody, now: NOW })
    const next = postponeBlock(p, p.blocks[0], { isDone: nobody, now: NOW })
    expectSound(next)
    expect(find(next, slot(0, 4, 20))).toMatchObject({ courseId: 2, pinned: true })
  })

  it('最後一格也能順延', () => {
    const p = plan()
    const next = postponeBlock(p, p.blocks.at(-1), { isDone: nobody, now: NOW })
    expectSound(next)
    expect(blockStart(next, next.blocks.at(-1)) > blockStart(p, p.blocks.at(-1))).toBe(true)
  })
})

describe('重新排課', () => {
  it('錯過之後從現在排，這一週已經上完的還看得到', () => {
    const wednesday = new Date(2026, 5, 3, 12)
    const isDone = doneUntil({ 1: 3 })
    const before = plan()
    expect(before.blocks[0].lessonNos.every((no) => isDone(1, no))).toBe(true)
    const next = replan(before, { isDone, now: wednesday })
    expect(next.blocks[0]).toMatchObject(slot(0, 0, 19))
    expect(next.blocks.slice(1).every((b) => blockStart(next, b) > wednesday)).toBe(true)
    expect(getMissed(next, { isOwned: () => true, isLessonDone: isDone }, wednesday)).toEqual([])
    expect(next.courses.map((c) => c.color)).toEqual(before.courses.map((c) => c.color))
  })

  it('提前上完：後面的課可以往前移，挪過的空位也讓出來', () => {
    const learning = (isLessonDone) => ({ isOwned: () => true, isLessonDone })
    const moved = moveBlock(plan(), plan().blocks.filter((b) => b.courseId === 1).at(-1), slot(1, 4, 21), { isDone: nobody, now: NOW })
    expect(getAhead(moved, learning(nobody), NOW)).toEqual([])
    /* 今天的時段只是早點上完，不算超前 */
    expect(getAhead(moved, learning(doneUntil({ 1: moved.blocks[0].lessonNos.at(-1) })), NOW)).toEqual([])

    const isDone = doneUntil({ 1: 99 })
    const ahead = moved.blocks.filter((b) => b.courseId === 1 && blockStart(moved, b).getDate() !== NOW.getDate())
    expect(getAhead(moved, learning(isDone), NOW)).toEqual(ahead)
    const next = replan(moved, { isDone, now: NOW })
    expectSound(next, isDone)
    expect(next.blocks[0]).toMatchObject({ ...slot(0, 0, 19), courseId: 2 })
    expect(getAhead(next, learning(isDone), NOW)).toEqual([])
    /* 全部上完，或先上完的排在最後面，就沒有課可以往前移 */
    expect(getAhead(moved, learning(() => true), NOW)).toEqual([])
    expect(getAhead(plan(), learning(doneUntil({ 2: 99 })), NOW)).toEqual([])
    /* 後面只剩自己挪過的位置，也不會移動 */
    const fixed = { ...moved, blocks: moved.blocks.map((b) => ({ ...b, pinned: b.courseId === 2 })) }
    expect(getAhead(fixed, learning(isDone), NOW)).toEqual([])
  })

  it('隔了幾週才回來，起始日換成本週', () => {
    const later = new Date(2026, 5, 24, 9)
    const next = replan(plan(), { isDone: nobody, now: later })
    expect(next.startDate).toBe('2026-06-22')
    expect(next.blocks[0]).toMatchObject(slot(0, 2, 19))
  })

  it('每次 30 分鐘：每週時數減半、每格一章', () => {
    const p = plan({ span: 0.5 })
    expectSound(p)
    expect(p.weeklyHours).toBe(2)
    expect(p.blocks[0]).toMatchObject({ span: 0.5, timeRange: '19:00–19:30' })
    expect(p.blocks.every((b) => b.lessonNos.length === 1)).toBe(true)
  })
})

it('每門課上完的日期；已經上完、沒排進課表或有錯過的就沒有', () => {
  const p = plan()
  const last = p.blocks.filter((b) => b.courseId === 1).at(-1)
  const learning = (isLessonDone = nobody) => ({ isOwned: () => true, isLessonDone })
  expect(finishOf(p, 1, learning(), NOW).getDate()).toBe(blockStart(p, last).getDate())
  expect(finishOf(p, 1, learning(), NOW) < finishOf(p, 2, learning(), NOW)).toBe(true)
  expect(finishOf(p, 3, learning(), NOW)).toBeNull()
  expect(finishOf(null, 1, learning(), NOW)).toBeNull()

  /* 上到 24:00 的課算當天上完，不是隔天 */
  const late = { ...p, blocks: [{ ...p.blocks[0], startHour: 23 }] }
  expect(finishOf(late, 1, learning(), NOW).getDate()).toBe(1)

  /* 錯過第一格之後，原本的日期就不準了；補上完又恢復 */
  const nextDay = new Date(2026, 5, 2, 9)
  expect(finishOf(p, 1, learning(), nextDay)).toBeNull()
  expect(finishOf(p, 1, learning(doneUntil({ 1: p.blocks[1].lessonNos.at(-1) })), nextDay).getDate()).toBe(blockStart(p, last).getDate())
  expect(finishOf(p, 1, learning(doneUntil({ 1: 99 })), nextDay)).toBeNull()
})

it('上到一半的先排，其餘由基礎到實戰', () => {
  const course = (id, level, status) => ({ id, level, status, requires: [] })
  const list = [course(8, '實戰', 'not-started'), course(1, '基礎', 'not-started'), course(5, '進階', 'in-progress'), course(2, '基礎', 'completed')]
  expect(studyOrder(list).map((c) => c.id)).toEqual([5, 1, 8])
})
