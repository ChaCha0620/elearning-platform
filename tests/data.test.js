import { describe, expect, it } from 'vitest'
import { courses, getCourse } from '../src/data/courses.js'
import { getLessons } from '../src/data/curriculum.js'
import { domains as lines, getPathStats, getStation, pathPrice } from '../src/data/learningPaths.js'
import { prerequisites } from '../src/data/prerequisites.js'
import { coursePathImpact, pathSkills } from '../src/data/skills.js'
import { skillRecommendations } from '../src/data/skillRecommendations.js'
import { filterCourses, sortByMatch } from '../src/utils/courseSearch.js'

describe('課程資料一致', () => {
  it('id 不重複，章節數與目錄相同，且都有技能加分', () => {
    expect(new Set(courses.map((c) => c.id)).size).toBe(courses.length)
    for (const c of courses) {
      expect(getLessons(c.id)).toHaveLength(c.lessonCount)
      expect(coursePathImpact[c.id]).toBeTruthy()
    }
  })

  it('技能加分只用有定義的維度', () => {
    for (const impact of Object.values(coursePathImpact)) {
      for (const [path, skills] of Object.entries(impact)) {
        const keys = pathSkills[path].dimensions.map((d) => d.key)
        expect(keys).toEqual(expect.arrayContaining(Object.keys(skills)))
      }
    }
  })

  it('每門實戰課都有先修課，且先修課不是實戰', () => {
    const projects = courses.filter((c) => c.module === '實戰').map((c) => c.id)
    expect(Object.keys(prerequisites).map(Number).sort((a, b) => a - b)).toEqual(projects.sort((a, b) => a - b))
    for (const ids of Object.values(prerequisites)) ids.forEach((id) => expect(getCourse(id).level).not.toBe('實戰'))
  })

  it('推薦課程都存在', () => {
    Object.values(skillRecommendations).flat().forEach(({ id }) => expect(getCourse(id)).toBeTruthy())
  })

  it('路徑涵蓋所有課程，總價等於各課折扣價加總', () => {
    const domains = lines.map((l) => l.domain)
    expect(new Set(courses.map((c) => c.category))).toEqual(new Set(domains))
    expect(domains.reduce((s, d) => s + getPathStats(d).count, 0)).toBe(courses.length)
    const sum = courses.filter((c) => c.category === domains[0]).reduce((s, c) => s + pathPrice(c), 0)
    expect(Number(getPathStats(domains[0]).bundlePrice.replace(/\D/g, ''))).toBe(sum)
  })
})

describe('站碼', () => {
  it('每門課都有唯一的站碼，開頭是路線代號，程度由淺到深', () => {
    const codes = courses.map((c) => getStation(c.id).code)
    expect(new Set(codes).size).toBe(courses.length)
    for (const l of lines) {
      const list = courses.filter((c) => c.category === l.domain).sort((a, b) => getStation(a.id).code.localeCompare(getStation(b.id).code))
      expect(getStation(list[0].id).code).toBe(`${l.code}01`)
      expect(list[0].level).toBe('基礎')
      expect(list.at(-1).level).toBe('實戰')
    }
  })
})

describe('搜尋', () => {
  it('條件可以疊加，也會比對框架與標籤', () => {
    const list = filterCourses(courses, { keyword: 'REACT', level: '基礎' })
    expect(list.length).toBeGreaterThan(0)
    list.forEach((c) => expect(c.level).toBe('基礎'))
    expect(filterCourses(courses, { price: 'NT$1,000 以下' }).every((c) => c.priceValue < 1000)).toBe(true)
    expect(filterCourses(courses, { keyword: '不存在的課程' })).toEqual([])
  })

  it('最推薦排第一，其餘依符合度；不改動原陣列', () => {
    const list = courses.slice(0, 3)
    const [a, b, c] = list.map((x) => x.id)
    const items = [{ courseId: a, matchPercent: 90 }, { courseId: b, matchPercent: 20 }, { courseId: c, matchPercent: 50, isTop: true }]
    expect(sortByMatch(list, items).map((x) => x.id)).toEqual([c, a, b])
    expect(list.map((x) => x.id)).toEqual([a, b, c])
  })
})
