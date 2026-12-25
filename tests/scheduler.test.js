import { describe, expect, it } from 'vitest'
import { buildSchedule, describeLessons, packLessons, shiftSlots } from '../src/utils/scheduler.js'

const MONDAY = new Date(2026, 5, 1)
const lesson = (no, minutes) => ({ no, label: no, title: `章節${no}`, moduleTitle: '模組', seconds: minutes * 60 })
const course = (id, count, minutes = 60) => ({ id, lessons: Array.from({ length: count }, (_, i) => lesson(`${id}-${i + 1}`, minutes)) })
/* 只開放週一與週三 19、20 點 */
const availability = Array.from({ length: 7 }, (_, d) => ({ 19: d === 0 || d === 2, 20: d === 0 || d === 2 }))
const run = (options) => buildSchedule({ courses: [course(1, 3)], availability, startDate: MONDAY, now: MONDAY, ...options })
const at = (blocks) => blocks.map((b) => [b.weekOffset, b.dayIdx, b.startHour])
const slot = (weekOffset, dayIdx, startHour, rest) => ({ weekOffset, dayIdx, startHour, ...rest })

describe('packLessons', () => {
  it('把短章節合併到同一小時，不漏掉也不重複', () => {
    const slots = packLessons([lesson('1', 20), lesson('2', 20), lesson('3', 20), lesson('4', 50)])
    expect(slots.map((s) => s.lessonNos)).toEqual([['1', '2', '3'], ['4']])
  })

  it('每次只有 30 分鐘時，一格就是一章', () => {
    const slots = packLessons([lesson('1', 22), lesson('2', 30), lesson('3', 18)], 0.5)
    expect(slots.map((s) => s.lessonNos)).toEqual([['1'], ['2'], ['3']])
  })
})

it('時段的名稱：只有一章寫章名，連著幾章寫單元名稱', () => {
  const lessons = [{ label: '1-2', title: '選擇器', moduleTitle: '樣式' }, { label: '1-3', title: '盒模型', moduleTitle: '樣式' }]
  expect(describeLessons(lessons.slice(0, 1))).toEqual({ chapter: '1-2 選擇器', section: '1-2' })
  expect(describeLessons(lessons)).toEqual({ chapter: '1-2 ~ 1-3 樣式', section: '1-2~1-3' })
})

describe('buildSchedule', () => {
  it('依時間先後填入可用時段', () => {
    expect(at(run().blocks)).toEqual([[0, 0, 19], [0, 0, 20], [0, 2, 19]])
  })

  it('本週已經過去的時段不排', () => {
    const { blocks } = run({ now: new Date(2026, 5, 3, 19, 30) })
    expect(at(blocks)).toEqual([[0, 2, 20], [1, 0, 19], [1, 0, 20]])
  })

  it('凌晨的時段排在當天最前面', () => {
    const night = Array.from({ length: 7 }, (_, d) => ({ 0: d === 1 || d === 2, 23: d === 0 || d === 1 }))
    expect(at(run({ availability: night }).blocks)).toEqual([[0, 0, 23], [0, 1, 0], [0, 1, 23]])
  })

  it('跳過封鎖時段，後面的章節順延', () => {
    const { blocks } = run({ blocked: [slot(0, 0, 20)] })
    expect(at(blocks)).toEqual([[0, 0, 19], [0, 2, 19], [0, 2, 20]])
    expect(blocks.flatMap((b) => b.lessonNos)).toEqual(['1-1', '1-2', '1-3'])
  })

  it('優先的課程先排完', () => {
    const { blocks } = run({ courses: [course(2, 2), course(1, 2)] })
    expect(blocks.map((b) => b.courseId)).toEqual([2, 2, 1, 1])
  })

  it('自己挪過去的時段留給那門課，其餘照原本的順序', () => {
    const { blocks } = run({ courses: [course(1, 3), course(2, 2)], blocked: [slot(0, 0, 20)], pins: [slot(0, 4, 21.5, { courseId: 1 })] })
    expect(blocks.map((b) => [b.courseId, b.lessonNos[0], b.dayIdx, b.startHour])).toEqual([
      [1, '1-1', 0, 19], [1, '1-2', 2, 19], [2, '2-1', 2, 20], [1, '1-3', 4, 21.5], [2, '2-2', 0, 19]
    ])
    expect(blocks.filter((b) => b.pinned)).toHaveLength(1)
  })

  it('挪過去的時段蓋到原本的可用時段時，不會重疊', () => {
    const { blocks } = run({ pins: [slot(0, 0, 19.5, { courseId: 1 })] })
    expect(at(blocks)).toEqual([[0, 0, 19.5], [0, 2, 19], [0, 2, 20]])
  })

  it('沒有可用時段或排不完時，回報剩餘數量', () => {
    expect(run({ availability: availability.map(() => ({})) })).toEqual({ blocks: [], unplaced: 3 })
    const { blocks, unplaced } = run({ courses: [course(1, 210)] })
    expect(blocks.length + unplaced).toBe(210)
    expect(unplaced).toBe(210 - 52 * 4)
  })
})

it('舊課表的時段換算到新的起始週，過去的捨棄', () => {
  expect(shiftSlots([slot(0, 1, 9), slot(3, 1, 9)], 2)).toEqual([slot(1, 1, 9)])
})
