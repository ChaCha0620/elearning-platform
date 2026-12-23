// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { persistPlugin } from '../src/stores/persist.js'
import { useCartStore } from '../src/stores/cart.js'
import { useLearningStore } from '../src/stores/learning.js'
import { useScheduleStore } from '../src/stores/schedule.js'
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
  learning.enroll(useCartStore().items.map((i) => i.id))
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
})

describe('cart', () => {
  it('不能加入已擁有的課，同一門課不重複', () => {
    setLearning([3])
    const cart = useCartStore()
    cart.addToCart(3)
    cart.addToCart(8)
    cart.addToCart(8, { price: 1000 })
    expect(cart.items).toEqual([{ id: 8, price: 1000 }])
  })
})

it('沒有起始日的舊課表仍從原本的日期算起', () => {
  const schedule = useScheduleStore()
  expect(schedule.currentPlan).toBeNull()
  schedule.savePlan({ blocks: [] })
  expect(schedule.currentPlan.startDate).toBe('2026-03-30')
  schedule.savePlan({ blocks: [], startDate: '2026-12-21' })
  expect(schedule.currentPlan.startDate).toBe('2026-12-21')
})
