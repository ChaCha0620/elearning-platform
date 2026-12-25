// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { persistPlugin } from '../src/stores/persist.js'
import { GUEST_ID } from '../src/stores/auth.js'
import { useCartStore } from '../src/stores/cart.js'
import { useLearningStore } from '../src/stores/learning.js'
import { useOrdersStore } from '../src/stores/orders.js'
import { useProfileStore } from '../src/stores/profile.js'
import { useScheduleStore } from '../src/stores/schedule.js'
import { useCourseContent } from '../src/composables/useCourseContent.js'
import { getCourse } from '../src/data/courses.js'
import { getLessons } from '../src/data/curriculum.js'
import { getPathDimensions } from '../src/utils/skillAnalysis.js'

/* 模擬開啟頁面；再呼叫一次等於重新整理 */
function openPage() {
  const pinia = createPinia().use(persistPlugin)
  createApp({}).use(pinia)
  setActivePinia(pinia)
}

/* 清掉示範資料，改用指定的學習紀錄（$patch 物件會合併，所以直接取代） */
function setLearning(enrolledIds, completions = {}) {
  const learning = useLearningStore()
  learning.enrolledIds = enrolledIds
  learning.completions = completions
  return learning
}

const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString() }

beforeEach(() => {
  localStorage.clear()
  openPage()
})

it('買課、上課、能力分數上升，重新整理後仍在', () => {
  const learning = setLearning([])
  const score = () => getPathDimensions('frontendDev', useLearningStore().enrolledCourses).reduce((s, d) => s + d.current, 0)

  useCartStore().addToCart(3)
  learning.enroll(useCartStore().ids)
  useCartStore().clearCart()
  expect(score()).toBe(0)

  getLessons(3).forEach((l) => learning.completeLesson(3, l.no))
  const done = score()
  expect(done).toBeGreaterThan(0)

  openPage()
  expect(useLearningStore().enrolledCourse(3)).toMatchObject({ progress: 100, status: 'completed' })
  expect(score()).toBe(done)
})

describe('learning', () => {
  it('沒買的課、不存在的章節、重複完成都不計', () => {
    const learning = setLearning([3])
    const [first] = getLessons(3)
    expect(learning.completeLesson(1, first.no)).toBe(false)
    expect(learning.completeLesson(3, '99.9')).toBe(false)
    expect(learning.completeLesson(3, first.no)).toBe(true)
    expect(learning.completeLesson(3, first.no)).toBe(false)
  })

  it('連續天數：今天還沒學算到昨天，中斷兩天歸零', () => {
    const learning = setLearning([3], { 3: { a: daysAgo(1), b: daysAgo(2), c: daysAgo(4) } })
    expect(learning.currentStreak).toBe(2)
    learning.completions = { 3: { a: daysAgo(2), b: daysAgo(3), c: daysAgo(4) } }
    expect(learning.currentStreak).toBe(0)
    expect(learning.longestStreak).toBe(3)
  })

  describe('熬夜上課', () => {
    afterEach(() => { vi.useRealTimers() })
    it('凌晨 4 點以前算前一天，連續天數不會斷', () => {
      const at = (d, h) => new Date(2026, 5, d, h, 30).toISOString()
      const learning = setLearning([3], { 3: { a: at(1, 23), b: at(3, 1), c: at(3, 23) } })
      vi.useFakeTimers({ now: new Date(2026, 5, 4, 2) })
      expect(learning.currentStreak).toBe(3)
      expect(learning.dailyCounts).toEqual({ '2026-06-01': 1, '2026-06-02': 1, '2026-06-03': 1 })
    })
  })

  describe('章節不用照順序', () => {
    const statuses = (id) => useCourseContent(id).modules.value.flatMap((m) => m.lessons.map((l) => l.status))

    it('買了就全部能看；沒買只有第一章能試看', () => {
      setLearning([3])
      expect(statuses(3)).not.toContain('locked')
      expect(statuses(5)[0]).toBe('preview')
      expect(new Set(statuses(5).slice(1))).toEqual(new Set(['locked']))
    })

    it('從最近看的那一章接著上，後面都上完了再回頭補跳過的', () => {
      const learning = setLearning([3])
      const nos = getLessons(3).map((l) => l.no)
      expect(learning.nextLesson(3).no).toBe(nos[0])
      learning.savePosition(3, nos[4], 12)
      expect(learning.nextLesson(3).no).toBe(nos[4])
      learning.completeLesson(3, nos[4])
      expect(learning.nextLesson(3).no).toBe(nos[5])
      expect(statuses(3)[5]).toBe('current')

      nos.slice(5).forEach((no) => learning.completeLesson(3, no))
      expect(learning.nextLesson(3).no).toBe(nos[0])
      expect(useCourseContent(3).modules.value[0].status).toBe('current')
    })

    it('標記完成可以改回來，改回來之後就從那一章接著上', () => {
      const learning = setLearning([3])
      const nos = getLessons(3).map((l) => l.no)
      nos.forEach((no) => learning.completeLesson(3, no))
      expect(learning.nextLesson(3)).toBeNull()
      learning.undoLesson(3, nos[2])
      expect(learning.enrolledCourse(3).completedChapters).toBe(nos.length - 1)
      expect(learning.nextLesson(3).no).toBe(nos[2])
    })
  })
})

describe('cart', () => {
  it('不能加入已擁有的課，同一門課不重複', () => {
    setLearning([3])
    const cart = useCartStore()
    cart.addToCart(3)
    cart.addToCart(8)
    cart.addToCart(8)
    expect(cart.ids).toEqual([8])
  })

  it('讀得回舊格式的購物車與訂單', () => {
    localStorage.setItem('xueyidian:cart:guest', JSON.stringify({ items: [{ id: 8, price: 1000 }, { id: 5, price: null }] }))
    localStorage.setItem('xueyidian:orders:guest', JSON.stringify({ list: [{ id: 'XY1', platformDiscount: 50 }] }))
    openPage()
    expect(useCartStore().ids).toEqual([8, 5])
    expect(useOrdersStore().list).toEqual([{ id: 'XY1', bundleDiscount: 50 }])
  })
})

it('舊版存下來的課表：補上起始日、每格長度、顏色與優先順序', () => {
  const saved = {
    courses: [{ id: 3, title: 'A' }, { id: 5, title: 'B' }], blocks: [],
    savedTimeSlots: [{ 19: true }], savedSelectedCourseIds: [3, 5], savedCourseWeights: { 3: 2, 5: 1 },
    savedBlockedSlots: [{ dayIdx: 0, hour: 19, weekOffset: 1 }]
  }
  const open = (plan) => {
    localStorage.setItem('xueyidian:schedule:guest', JSON.stringify({ plan }))
    openPage()
    return useScheduleStore().plan
  }
  const plan = open(saved)
  expect(plan).toMatchObject({ startDate: '2026-03-30', span: 1, savedSelectedCourseIds: [5, 3], savedBlockedSlots: [{ dayIdx: 0, startHour: 19, weekOffset: 1 }] })
  expect(new Set(plan.courses.map((c) => c.color)).size).toBe(2)
  expect(open({ ...plan, startDate: '2026-12-21', span: 0.5 })).toEqual({ ...plan, startDate: '2026-12-21', span: 0.5 })
  expect(open(null)).toBeNull()
})

it('課名與章節名稱改過以後，存起來的課表顯示現在的名稱，時間與章節不變', () => {
  const block = { courseId: 1, title: '舊課名', chapter: '1-1 舊章名', section: '1-1', lessonNos: [1], weekOffset: 0, dayIdx: 0, startHour: 19, span: 1, timeRange: '19:00–20:00' }
  const plan = { startDate: '2026-12-21', span: 1, courses: [{ id: 1, title: '舊課名', color: '#123456' }], blocks: [block], savedTimeSlots: [{ 19: true }], savedSelectedCourseIds: [1], savedBlockedSlots: [] }
  localStorage.setItem('xueyidian:schedule:guest', JSON.stringify({ plan }))
  openPage()
  const now = useScheduleStore().plan
  const [lesson] = getLessons(1)
  expect(now.courses[0]).toEqual({ id: 1, title: getCourse(1).title, color: '#123456' })
  expect(now.blocks[0]).toEqual({ ...block, title: getCourse(1).title, chapter: `${lesson.label} ${lesson.title}` })
})

describe('選課條件', () => {
  const profile = () => useProfileStore()
  const none = { skills: [], interests: [] }

  it('說的程度只記在當時選的領域；換方向時，之前的領域還記得', () => {
    profile().clearPrefs()
    profile().updatePrefs({ domains: ['uiuxDesign'], level: 2 })
    profile().updatePrefs({ domains: ['frontendDev'], level: 0 })
    expect(profile().prefs).toMatchObject({ domains: ['frontendDev'], level: null, levels: { uiuxDesign: 2, frontendDev: 0 } })
  })

  it('程度測驗只更新那個領域，不改變想學的方向', () => {
    profile().clearPrefs()
    profile().updatePrefs({ domains: ['uiuxDesign'], level: 2 })
    profile().rateDomain('frontendDev', 1, { 'frontendDev.htmlCss': 50 }, 'test')
    expect(profile().prefs).toMatchObject({ domains: ['uiuxDesign'], levels: { uiuxDesign: 2, frontendDev: 1 } })
    expect(profile().selfSkills).toEqual({ 'frontendDev.htmlCss': 50 })
  })

  it('推測的程度不蓋掉測過的；自己改口時，那個領域的逐項分數才重新來過', () => {
    profile().clearPrefs()
    profile().rateDomain('frontendDev', 1, { 'frontendDev.htmlCss': 50 }, 'test')
    profile().rateDomain('dataScience', 1, { 'dataScience.python': 25 }, 'test')
    profile().applyDiagnosis({ prefs: { ...none, domains: ['frontendDev'], level: 0 }, assume: true })
    expect(profile().prefs.levels.frontendDev).toBe(1)
    expect(profile().selfSkills['frontendDev.htmlCss']).toBe(50)

    profile().updatePrefs({ levels: { frontendDev: 0 } })
    expect(profile().selfSkills).toEqual({ 'dataScience.python': 25 })
  })

  it('清除條件可以復原', () => {
    profile().clearPrefs()
    profile().rateDomain('frontendDev', 1, { 'frontendDev.htmlCss': 50 }, 'test')
    const undo = profile().clearPrefs()
    expect([profile().prefs, profile().selfSkills]).toEqual([null, {}])
    undo()
    expect(profile().prefs.levels).toEqual({ frontendDev: 1 })
    expect(profile().selfSkills).toEqual({ 'frontendDev.htmlCss': 50 })
  })

  it('說過每週有幾小時，適配度的時間條件就跟著算', () => {
    profile().clearPrefs()
    profile().setWeeklyHours(3)
    expect([profile().weeklyGoal, profile().prefs]).toEqual([3, null])
    profile().updatePrefs({ domains: ['frontendDev'], level: 0 })
    profile().setWeeklyHours(8)
    expect([profile().weeklyGoal, profile().prefs.hours]).toEqual([8, 8])
  })

  it('舊資料的整體程度，會搬到當時選的領域', () => {
    localStorage.setItem(`xueyidian:profile:${GUEST_ID}`, JSON.stringify({
      weeklyGoal: 5, avatarColor: '#1B3A5C', favorites: [], known: [], tips: [],
      selfSkills: { 'dataScience.python': 50, 'dataScience.statistics': 50 },
      prefs: { domains: ['frontendDev'], level: 1, skills: [], interests: [], source: 'manual' }
    }))
    openPage()
    expect(profile().prefs).toMatchObject({ domains: ['frontendDev'], level: null, levels: { frontendDev: 1, dataScience: 2 } })
  })
})
