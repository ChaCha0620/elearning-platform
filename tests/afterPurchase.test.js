// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useFit } from '../src/composables/useFit.js'
import { useNextStep } from '../src/composables/useNextStep.js'
import { getCourse } from '../src/data/courses.js'
import { getCurriculum, getLessons } from '../src/data/curriculum.js'
import { useCartStore } from '../src/stores/cart.js'
import { useLearningStore } from '../src/stores/learning.js'
import { useNotesStore } from '../src/stores/notes.js'
import { useOrdersStore } from '../src/stores/orders.js'
import { persistPlugin } from '../src/stores/persist.js'
import { useProfileStore } from '../src/stores/profile.js'
import { useRewardsStore } from '../src/stores/rewards.js'
import { useScheduleStore } from '../src/stores/schedule.js'
import { getCourseFiles } from '../src/utils/courseFiles.js'
import { getPathInProgress } from '../src/utils/skillAnalysis.js'

beforeEach(() => {
  localStorage.clear()
  const pinia = createPinia().use(persistPlugin)
  createApp({}).use(pinia)
  setActivePinia(pinia)
})

function buy(...ids) {
  const cart = useCartStore()
  ids.forEach((id) => cart.addToCart(id))
  return useOrdersStore().checkout()
}
const finish = (id, count = Infinity) => getLessons(id).slice(0, count).forEach((l) => useLearningStore().completeLesson(id, l.no))

describe('退課', () => {
  it('依實付比例退款，並收回課程、進度與課表時段；筆記保留', () => {
    const order = buy(3, 20)
    finish(3, 1)
    useNotesStore().add({ courseId: 3, lessonNo: 1, seconds: 5, text: '先記下來' })
    useScheduleStore().savePlan({
      startDate: '2026-12-21', courses: [{ id: 3, title: 'A' }, { id: 20, title: 'B' }],
      blocks: [{ courseId: 3 }, { courseId: 20 }], savedSelectedCourseIds: [3, 20]
    })

    const paid = useOrdersStore().refund(order.id, 3)
    expect(paid).toBe(Math.round((order.total * getCourse(3).priceValue) / order.subtotal))
    expect(useLearningStore().isOwned(3)).toBe(false)
    expect(useLearningStore().completions[3]).toBeUndefined()
    expect(useScheduleStore().plan.blocks).toEqual([{ courseId: 20 }])
    expect(useNotesStore().items).toHaveLength(1)

    /* 同一門課不能退兩次；最後一門也退掉時清空課表 */
    expect(useOrdersStore().refund(order.id, 3)).toBeNull()
    useOrdersStore().refund(order.id, 20)
    expect(useScheduleStore().plan).toBeNull()
  })

  it('超過 7 天或進度超過 20% 就不能退，並說明原因', () => {
    const orders = useOrdersStore()
    const order = buy(3)
    const [item] = orders.list[0].items
    expect(orders.refundProblem(orders.list[0], item)).toBe('')

    finish(3, Math.ceil(getLessons(3).length * 0.3))
    expect(orders.refundProblem(orders.list[0], item)).toContain('20%')
    expect(orders.refund(order.id, 3)).toBeNull()

    useLearningStore().completions = {}
    orders.list[0].createdAt = new Date(Date.now() - 8 * 86400000).toISOString()
    expect(orders.refundProblem(orders.list[0], item)).toContain('7 天')
    expect(useLearningStore().isOwned(3)).toBe(true)
  })
})

it('React 架構大師：進度到 90% 而且作業都交了才解鎖', () => {
  buy(5)
  const learning = useLearningStore()
  const badge = () => useRewardsStore().badges.find((b) => b.name === 'React 架構大師')
  const homework = getCurriculum(5).filter((u) => u.assignment)
  expect(homework.length).toBeGreaterThan(0)

  finish(5, Math.ceil(getLessons(5).length * 0.9))
  expect(badge()).toMatchObject({ status: 'locked' })
  expect(badge().remainText).toContain('作業')
  homework.forEach((u) => learning.submitAssignment(5, u.index, { text: '完成說明'.repeat(10), link: '' }))
  expect(badge().status).toBe('unlocked')
})

describe('下一步只給一件事', () => {
  const kicker = () => useNextStep().value.kicker

  it('依狀態從找方向、選課、上課、測驗到補下一個缺口', () => {
    expect(kicker()).toBe('先決定方向')
    useProfileStore().updatePrefs({ domains: ['frontendDev'], level: 0, skills: [], interests: [], hints: [], source: 'manual' })
    expect(kicker()).toBe('選第一門課')
    /* 推薦的第一門課不會有還沒具備的先修 */
    const step = useNextStep().value
    expect(getCourse(step.actions[0].to.params.id).requires).toEqual([])

    buy(1)
    expect(kicker()).toBe('開始學習')
    finish(1, 1)
    expect(kicker()).toBe('繼續學習')
    finish(1)
    expect(kicker()).toBe('課都上完了')
    useLearningStore().saveQuizResult(1, 5, 5, true)
    expect(kicker()).toBe('補下一個缺口')
  })
})

it('進行中的課程只列對這個領域有幫助的，並標出最能強化的能力', () => {
  buy(5, 11)
  finish(5, 1)
  finish(11, 1)
  const list = getPathInProgress('frontendDev', useLearningStore().enrolledCourses)
  expect(list.map((c) => c.id)).toContain(5)
  expect(list.find((c) => c.id === 5).boost).toContain('框架')
  expect(getPathInProgress('dataScience', useLearningStore().enrolledCourses)).toEqual([])
})

it('試看只拿得到本章講義與大綱，擁有課程才有整份講義與筆記', () => {
  const course = getCourse(5)
  const modules = getCurriculum(5).map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, status: 'locked' })) }))
  const base = { course, modules, lesson: modules[0].lessons[0], notes: [{ lessonNo: 1, seconds: 5, text: '重點' }] }
  const names = (owned) => getCourseFiles({ ...base, owned }).map((f) => f.name)
  expect(names(false)).toEqual(['1-1 講義.md', '課程大綱.md'])
  expect(names(true)).toEqual(expect.arrayContaining(['完整講義.md', '我的筆記.md']))
})

it('先選折價券再選課：購物車清空前都記得，結帳後才歸零', () => {
  const cart = useCartStore()
  cart.coupon = 'CSS 魔法師'
  cart.addToCart(3)
  cart.removeFromCart(3)
  expect(cart.coupon).toBe('CSS 魔法師')
  buy(3)
  expect(cart.coupon).toBe('')
})

it('先修課一起放進購物車後就不再說還缺；適配度不變，清單才不會跳來跳去', () => {
  useProfileStore().updatePrefs({ domains: ['frontendDev'], level: 1 })
  const cart = useCartStore()
  const { prereqs, fit } = useFit()
  const nextjs = getCourse(8)
  const waiting = () => prereqs(nextjs).filter((p) => p.status === 'missing').map((p) => p.course.id)
  const [first] = waiting()
  const before = fit(nextjs).percent
  cart.addToCart(first)
  expect(waiting()).not.toContain(first)
  expect(prereqs(nextjs).find((p) => p.course.id === first).status).toBe('cart')
  expect(fit(nextjs).percent).toBe(before)
})
