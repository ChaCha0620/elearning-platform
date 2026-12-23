import { describe, expect, it } from 'vitest'
import { coursePathImpact, pathSkills } from '../src/data/skills.js'
import { getEstimatedGain, getGapAdvice, getPathDimensions, getPathMastery, getPathRecommendations, getTopGaps } from '../src/utils/skillAnalysis.js'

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
  it('推薦課程排除已擁有的', () => {
    const before = getPathRecommendations('frontendDev', []).map((c) => c.id)
    const after = getPathRecommendations('frontendDev', [enrolled(before[0], 0)]).map((c) => c.id)
    expect(after).toEqual(before.filter((id) => id !== before[0]))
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
