import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bundles } from '../src/data/bundles.js'
import { courses, getCourse, levelRank } from '../src/data/courses.js'
import { getCurriculum, getLessons, stepsOf } from '../src/data/curriculum.js'
import { domains, domainStats, topicOf } from '../src/data/domains.js'
import { coverMeta } from '../src/data/coverMeta.js'
import { findInstructors, getInstructor, instructorById, instructorNames, instructors, instructorStats, paces } from '../src/data/instructors.js'
import { coursePathImpact, pathSkills } from '../src/data/skills.js'
import { filterCourses } from '../src/utils/courseSearch.js'
import { ancestorsOf, inOrder } from '../src/utils/fit.js'
import { hourlyRates } from '../src/utils/pricing.js'

describe('課程資料一致', () => {
  it('id 不重複，章節數與目錄相同，且都有技能加分', () => {
    expect(new Set(courses.map((c) => c.id)).size).toBe(courses.length)
    for (const c of courses) {
      expect(getLessons(c.id)).toHaveLength(c.lessonCount)
      expect(coursePathImpact[c.id]).toBeTruthy()
    }
  })

  it('課綱：3～5 個單元，每個單元都寫得出學完會有什麼；一章 14～31 分鐘，加起來就是課程時數', () => {
    const titles = courses.map((c) => c.title)
    expect(new Set(titles).size).toBe(titles.length)
    for (const c of courses) {
      const units = getCurriculum(c.id)
      const lessons = getLessons(c.id)
      expect(units.length, c.title).toBeGreaterThanOrEqual(3)
      expect(units.length, c.title).toBeLessThanOrEqual(5)
      units.forEach((u) => expect(u.title && u.result && u.lessons.length >= 3, `${c.title}：${u.title}`).toBe(true))
      expect(new Set(lessons.map((l) => l.title)).size, `${c.title}有重複的章名`).toBe(lessons.length)
      lessons.forEach((l) => { expect(l.seconds).toBeGreaterThanOrEqual(14 * 60); expect(l.seconds).toBeLessThanOrEqual(32 * 60) })
      expect(Math.round(lessons.reduce((s, l) => s + l.seconds, 0) / 360) / 10, c.title).toBe(c.hours)
    }
  })

  it('每一章的三小段首尾相接，剛好是整章', () => {
    for (const seconds of [1, 61, 840, 1231, 1860]) {
      const steps = stepsOf(seconds)
      expect(steps.map((s) => s.key)).toEqual(['觀念', '跟著做', '換你試'])
      expect([steps[0].from, steps[2].to]).toEqual([0, seconds])
      expect([steps[1].from, steps[2].from]).toEqual([steps[0].to, steps[1].to])
      steps.forEach((s) => expect(s.minutes).toBeGreaterThanOrEqual(1))
    }
  })

  it('價格只看程度與時數；同一個領域裡，越後面的程度越貴', () => {
    const [basic, advanced, project] = ['基礎', '進階', '實戰'].map((l) => hourlyRates[l].rate)
    expect(basic < advanced && advanced < project).toBe(true)
    /* 尾數一律是 90，和時數 × 單價的差距在 60 元以內 */
    courses.forEach((c) => { expect(c.priceValue % 100).toBe(90); expect(Math.abs(c.priceValue - c.hours * hourlyRates[c.level].rate)).toBeLessThanOrEqual(60) })
    for (const d of domains) {
      const range = (level) => courses.filter((c) => c.category === d.name && c.level === level).map((c) => c.priceValue)
      expect(Math.max(...range('基礎')), d.label).toBeLessThan(Math.min(...range('進階')))
      expect(Math.max(...range('進階')), d.label).toBeLessThanOrEqual(Math.min(...range('實戰')))
    }
  })

  it('每門課都有自己的封面（卡片、大圖、沒有字的照片、縮圖），沒有多出來的圖', () => {
    const files = readdirSync('public/covers').sort()
    expect(files).toEqual(courses.flatMap((c) => ['', '-l', '-p', '-s'].map((kind) => `${c.id}${kind}.webp`)).sort())
    for (const c of courses) {
      const [color, focus] = coverMeta[c.id]
      expect(color).toMatch(/^#[0-9a-f]{6}$/)
      expect(focus).toBeGreaterThan(0)
      expect(focus).toBeLessThan(100)
    }
    expect(existsSync('public/image.png')).toBe(true)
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

  it('講師頁要的資料都齊全：照片、教法、從哪門課開始、不適合時換誰', () => {
    const files = readdirSync('public/instructors').sort()
    expect(files).toEqual(instructorNames.flatMap((n) => [`${instructors[n].id}.webp`, `${instructors[n].id}-s.webp`]).sort())
    expect(new Set(instructorNames.map((n) => instructors[n].id)).size).toBe(instructorNames.length)
    for (const name of instructorNames) {
      const t = getInstructor(name), stats = instructorStats(name)
      expect(instructorById(t.id).name).toBe(name)
      expect(paces.map((p) => p.name)).toContain(t.pace)
      expect(t.steps).toHaveLength(3)
      expect(t.focus && t.style && t.suits && t.quote && t.about).toBeTruthy()
      expect(getCourse(t.start).instructor, name).toBe(name)
      expect(instructors[t.instead.name], name).toBeTruthy()
      expect(t.instead.name).not.toBe(name)
      expect(stats.courses.length).toBeGreaterThan(0)
      expect(stats.byLevel.reduce((n, l) => n + l.courses.length, 0)).toBe(stats.courses.length)
    }
    expect(instructorById('nobody')).toBeNull()
  })

  it('打講師的名字找得到人：全名、一部分、加上稱呼都可以', () => {
    expect(findInstructors('王俊傑')).toEqual(['王俊傑'])
    expect(findInstructors('俊傑老師')).toEqual(['王俊傑'])
    expect(findInstructors('王俊傑 的 Vue')).toEqual(['王俊傑'])
    expect(findInstructors('React')).toEqual([])
    expect(findInstructors('老師')).toEqual([])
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
