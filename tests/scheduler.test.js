import { describe, expect, it } from 'vitest'
import { buildSchedule, packLessons, shiftBlocked } from '../src/utils/scheduler.js'

const MONDAY = new Date(2026, 5, 1)
const lesson = (no, minutes) => ({ no, label: no, title: `章節${no}`, moduleTitle: '模組', seconds: minutes * 60 })
const course = (id, count) => ({ id, lessons: Array.from({ length: count }, (_, i) => lesson(`${id}-${i + 1}`, 60)) })
/* 只開放週一與週三 19、20 點 */
const availability = Array.from({ length: 7 }, (_, d) => ({ 19: d === 0 || d === 2, 20: d === 0 || d === 2 }))
const run = (options) => buildSchedule({ courses: [course(1, 3)], availability, startDate: MONDAY, now: MONDAY, ...options })
const at = (blocks) => blocks.map((b) => [b.weekOffset, b.dayIdx, b.startHour])

describe('packLessons', () => {
  it('把短章節合併到同一小時，不漏掉也不重複', () => {
    const slots = packLessons([lesson('1', 20), lesson('2', 20), lesson('3', 20), lesson('4', 50)])
    expect(slots.map((s) => s.lessonNos)).toEqual([['1', '2', '3'], ['4']])
  })
})

describe('buildSchedule', () => {
  it('依時間先後填入可用時段', () => {
    expect(at(run().blocks)).toEqual([[0, 0, 19], [0, 0, 20], [0, 2, 19]])
  })

  it('本週已經過去的時段不排', () => {
    const { blocks } = run({ now: new Date(2026, 5, 3, 19, 30) })
    expect(at(blocks)).toEqual([[0, 2, 20], [1, 0, 19], [1, 0, 20]])
  })

  it('跳過封鎖時段，後面的章節順延', () => {
    const { blocks } = run({ blocked: [{ weekOffset: 0, dayIdx: 0, hour: 20 }] })
    expect(at(blocks)).toEqual([[0, 0, 19], [0, 2, 19], [0, 2, 20]])
    expect(blocks.flatMap((b) => b.lessonNos)).toEqual(['1-1', '1-2', '1-3'])
  })

  it('優先的課程先排完', () => {
    const { blocks } = run({ courses: [course(2, 2), course(1, 2)] })
    expect(blocks.map((b) => b.courseId)).toEqual([2, 2, 1, 1])
  })

  it('沒有可用時段或排不完時，回報剩餘數量', () => {
    expect(run({ availability: availability.map(() => ({})) })).toEqual({ blocks: [], unplaced: 3 })
    const { blocks, unplaced } = run({ courses: [course(1, 210)] })
    expect(blocks.length + unplaced).toBe(210)
    expect(unplaced).toBe(210 - 52 * 4)
  })
})

it('舊課表的封鎖時段換算到新的起始週，過去的捨棄', () => {
  const blocked = [{ weekOffset: 0, dayIdx: 1, hour: 9 }, { weekOffset: 3, dayIdx: 1, hour: 9 }]
  expect(shiftBlocked(blocked, 2)).toEqual([{ weekOffset: 1, dayIdx: 1, hour: 9 }])
})
