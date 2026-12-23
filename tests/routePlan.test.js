import { describe, expect, it } from 'vitest'
import { prerequisites } from '../src/data/prerequisites.js'
import { careerOptions } from '../src/utils/careerQuiz.js'
import { planRoute, routeLevels } from '../src/utils/routePlan.js'

const now = new Date('2026-01-05T09:00:00')
const careers = careerOptions.map((c) => c.key ?? c.value ?? c.id)
const levels = routeLevels.map((l) => l.key ?? l.value ?? l.id)

describe('首頁的學習路線試算', () => {
  it('每個方向、每種程度都排得出路線，課程不重複且先修在前', () => {
    for (const career of careers) for (const level of levels) {
      const ids = planRoute({ career, level, hoursPerWeek: 5, now }).stops.map((s) => s.course.id)
      expect(ids.length, `${career}/${level}`).toBeGreaterThan(0)
      expect(new Set(ids).size).toBe(ids.length)
      ids.forEach((id, i) => (prerequisites[id] || []).forEach((p) => {
        if (ids.includes(p)) expect(ids.indexOf(p), `${career}/${level}: ${p} 應在 ${id} 之前`).toBeLessThan(i)
      }))
    }
  })

  it('總時數等於各課相加，週次連續，投入越多越早完成', () => {
    const slow = planRoute({ career: careers[0], level: levels[0], hoursPerWeek: 3, now })
    const fast = planRoute({ career: careers[0], level: levels[0], hoursPerWeek: 12, now })
    expect(slow.hours).toBe(slow.stops.reduce((n, s) => n + s.course.hours, 0))
    expect(slow.weeks).toBe(Math.ceil(slow.hours / 3))
    expect(slow.stops[0].fromWeek).toBe(1)
    expect(slow.stops.at(-1).toWeek).toBe(slow.weeks)
    expect(fast.weeks).toBeLessThan(slow.weeks)
    expect(new Date(fast.arriveAt) < new Date(slow.arriveAt)).toBe(true)
  })
})
