import { describe, expect, it } from 'vitest'
import { coursePathImpact, pathSkills } from '../src/data/skills.js'
import { getCoursesForGap, getEstimatedGain, getGapAdvice, getPathDimensions, getPathMastery, getTopGaps, toStartingPoints } from '../src/utils/skillAnalysis.js'

const enrolled = (id, progress, extra = {}) => ({
  id, title: `課程${id}`, level: '基礎', progress, totalHours: 10, doneHours: progress / 10,
  status: progress === 0 ? 'not-started' : progress === 100 ? 'completed' : 'in-progress', ...extra
})
const framework = (list) => getPathDimensions('frontendDev', list).find((d) => d.key === 'framework')

describe('能力分數', () => {
  it('沒有課程時全部為 0，缺口等於目標', () => {
    for (const path of Object.keys(pathSkills)) {
      const dims = getPathDimensions(path, [])
      expect(getPathMastery(dims)).toBe(0)
      dims.forEach((d) => expect(d.gap).toBe(d.target))
    }
  })

  it('依完成度加權', () => {
    const full = coursePathImpact[5].frontendDev.framework
    expect(framework([enrolled(5, 50)]).current).toBe(Math.round(full / 2))
    expect(framework([enrolled(5, 100)]).current).toBe(full)
    expect(getEstimatedGain(enrolled(5, 50), 'frontendDev', 'framework')).toBe(Math.round(full / 2))
  })

  it('自評是起點，完成課程再往上加，而且不超過 100', () => {
    const user = { selfSkills: { 'frontendDev.framework': 50 } }
    const at = (list) => getPathDimensions('frontendDev', list, user).find((d) => d.key === 'framework')
    expect(at([]).current).toBe(50)
    const gain = getEstimatedGain(enrolled(5, 0), 'frontendDev', 'framework', 50)
    expect(at([enrolled(5, 100)]).current).toBe(50 + gain)
    expect(at([]).gap).toBe(at([]).target - 50)
  })

  it('測驗測出來的是「現在」的分數：不會和上過的課重複計算，也不會低於上課得到的分數', () => {
    const list = [enrolled(5, 100)]
    const earned = framework(list).current
    const after = (score) => {
      const user = { selfSkills: toStartingPoints({ 'frontendDev.framework': score }, list) }
      return getPathDimensions('frontendDev', list, user).find((d) => d.key === 'framework').current
    }
    expect(earned).toBeGreaterThan(25)
    for (const score of [50, 75]) expect(after(score)).toBe(Math.max(score, earned))
    expect(after(0)).toBe(earned)
    expect(toStartingPoints({ 'frontendDev.framework': 50 }, [])).toEqual({ 'frontendDev.framework': 50 })
  })

  it('分數封頂 100，缺口不為負', () => {
    const all = Object.keys(coursePathImpact).map((id) => enrolled(Number(id), 100))
    const dims = getPathDimensions('frontendDev', all)
    dims.forEach((d) => {
      expect(d.current).toBeLessThanOrEqual(100)
      expect(d.gap).toBeGreaterThanOrEqual(0)
    })
    expect(getTopGaps(dims).every((d) => d.gap > 0)).toBe(true)
  })
})

describe('建議', () => {
  it('補強課程：不推薦已擁有的，先修還沒具備的往後排', () => {
    const ids = (list, user) => getCoursesForGap('frontendDev', { enrolled: list, user, skillKey: 'framework' }).map((r) => r.course.id)
    const first = getCoursesForGap('frontendDev', { skillKey: 'framework' })[0]
    expect(first.gain).toBeGreaterThan(0)
    expect(first.fit.missing.length).toBeLessThanOrEqual(1)
    expect(ids([enrolled(first.course.id, 0)])).not.toContain(first.course.id)
    /* 有了 JavaScript 與 React 基礎，才輪到進階 */
    expect(ids([enrolled(2, 100), enrolled(3, 100)])[0]).toBe(5)
  })

  it('和選課頁同一套規則：在學 React、懂基礎的人先看到進階課，而不是分數加最多的實戰課', () => {
    const list = [enrolled(1, 100), enrolled(2, 100), enrolled(5, 40, { level: '進階' })]
    const user = { prefs: { domains: ['frontendDev'], level: 1 } }
    const picks = getCoursesForGap('frontendDev', { enrolled: list, user })
    expect(picks[0].course.level).toBe('進階')
    expect(picks.every((r) => r.course.topic !== 'Vue')).toBe(true)
    /* 沒選過的領域不套用程度，從不缺先修的課開始 */
    expect(getCoursesForGap('dataScience', { enrolled: list, user })[0].fit.missing).toEqual([])
  })

  it('分數還低時，不會說已具備紮實實力', () => {
    const list = [enrolled(5, 100, { level: '進階' })]
    const dimension = { ...framework(list), current: 27, target: 70, gap: 43 }
    expect(getGapAdvice('frontendDev', dimension, list)).toContain('還差 43 分')
    expect(getGapAdvice('frontendDev', { ...dimension, current: 65, gap: 5 }, list)).toContain('紮實實力')
  })

  it('沒有相關課程時建議從基礎開始，有進行中課程時點名該課', () => {
    expect(getGapAdvice('frontendDev', framework([]), [])).toContain('還沒有相關課程')
    const list = [enrolled(5, 50)]
    expect(getGapAdvice('frontendDev', framework(list), list)).toContain('課程5')
  })
})
