import { describe, expect, it } from 'vitest'
import { bundles } from '../src/data/bundles.js'
import { courses, getCourse, levelRank } from '../src/data/courses.js'
import { getLessons } from '../src/data/curriculum.js'
import { domains, domainStats, topicOf } from '../src/data/domains.js'
import { instructors } from '../src/data/instructors.js'
import { coursePathImpact, pathSkills } from '../src/data/skills.js'
import { filterCourses } from '../src/utils/courseSearch.js'
import { ancestorsOf, inOrder } from '../src/utils/fit.js'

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

  it('選課要參考的資訊每門課都有', () => {
    for (const c of courses) {
      expect(c.outcomes).toHaveLength(3)
      expect(c.suits.length).toBeGreaterThanOrEqual(2)
      expect(c.ready && c.tools && c.work).toBeTruthy()
      expect(c.practice).toBeGreaterThan(0)
      expect(c.practice).toBeLessThanOrEqual(100)
      expect(instructors[c.instructor]).toBeTruthy()
      expect(topicOf(c)).toBeTruthy()
      /* 不適合的人都有更適合的課可以改選 */
      c.notFor.forEach((n) => { expect(getCourse(n.instead)).toBeTruthy(); expect(n.instead).not.toBe(c.id) })
    }
  })

  it('先修課不會比課程本身難，也不會繞成一圈', () => {
    for (const c of courses) {
      c.requires.forEach((id) => expect(levelRank(getCourse(id).level)).toBeLessThanOrEqual(levelRank(c.level)))
      expect(ancestorsOf([c.id]).has(c.id)).toBe(false)
    }
  })

  it('每個領域都有基礎、進階、實戰，主題包含全部課程', () => {
    expect(domains.map((d) => d.key)).toEqual(expect.arrayContaining(Object.keys(pathSkills)))
    expect(domains.reduce((s, d) => s + domainStats(d.name).count, 0)).toBe(courses.length)
    domains.forEach((d) => domainStats(d.name).byLevel.forEach((l) => expect(l.count).toBeGreaterThan(0)))
  })

  it('常見搭配的課都存在，而且照順序上得接起來', () => {
    for (const b of bundles) {
      const list = b.courseIds.map(getCourse)
      expect(list.every(Boolean)).toBe(true)
      expect(inOrder(list).map((c) => c.level)).toEqual(list.map((c) => c.level))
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
})
