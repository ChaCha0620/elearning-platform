import { expect, test } from 'vitest'
import { courses, getCourse } from '../src/data/courses.js'
import { createDemoLearning, createDemoOrders, createDemoPlan } from '../src/data/demoLearning.js'
import { getLessons } from '../src/data/curriculum.js'
import { blockStart } from '../src/utils/agenda.js'
import { withColors } from '../src/utils/coursePlan.js'

test('示範帳號的課表：這週前幾天的都上完了，之後只排還沒完成的章節', () => {
  /* 週一到週日各看一次：[這週已經上完的格數, 下一格是星期幾] */
  const expected = [[0, 1], [0, 1], [2, 3], [2, 3], [4, 5], [4, 5], [5, 1]]
  expected.forEach(([finished, next], day) => {
    const now = new Date(2026, 11, 21 + day, 9)
    const plan = createDemoPlan(now)
    const { completions } = createDemoLearning(now)
    const isDone = (b) => b.lessonNos.every((no) => completions[b.courseId]?.[no])
    expect(plan.startDate).toBe('2026-12-21')
    expect(plan.blocks.map(isDone)).toEqual(plan.blocks.map((_, i) => i < finished))
    expect(plan.blocks.every((b) => blockStart(plan, b) > now === !isDone(b))).toBe(true)
    expect(plan.blocks[finished]).toMatchObject({ courseId: 12, title: getCourse(12).title, timeRange: next === 5 ? '10:00–11:00' : '19:00–20:00', dayIdx: next })
    /* 章節接得起來：剛上完的下一章，就是接下來要上的 */
    if (finished) expect(plan.blocks[finished - 1]).toMatchObject({ courseId: 12, lessonNos: expect.arrayContaining([plan.blocks[finished].lessonNos[0] - 1]) })
    const left = plan.savedSelectedCourseIds.reduce((n, id) => n + getLessons(id).length - Object.keys(completions[id]).length, 0)
    expect(plan.blocks.slice(finished).flatMap((b) => b.lessonNos)).toHaveLength(left)
  })
})

test('示範帳號的訂單：每一門已購課程剛好在一張訂單裡，買了之後才開始上', () => {
  const now = new Date(2026, 11, 24, 10)
  const { enrolledIds, completions } = createDemoLearning(now)
  const orders = createDemoOrders(now)
  expect(orders.flatMap((o) => o.items.map((i) => i.id)).sort((a, b) => a - b)).toEqual([...enrolledIds].sort((a, b) => a - b))
  for (const o of orders) {
    expect(o.total).toBe(o.subtotal - o.bundleDiscount - o.couponDiscount)
    for (const { id, price } of o.items) {
      expect(price).toBe(getCourse(id).priceValue)
      Object.values(completions[id] || {}).forEach((at) => expect(new Date(at) > new Date(o.createdAt), getCourse(id).title).toBe(true))
    }
  }
})

test('課表的顏色：先用領域的顏色，同領域的課不會同色；已經有的顏色不變', () => {
  const colors = (list) => withColors(list).map((c) => c.color)
  const inDomain = (label) => courses.filter((c) => c.categoryLabel === label).slice(0, 3).map(({ id }) => ({ id }))
  const [first, second, third] = colors(inDomain('前端開發'))
  expect(new Set([first, second, third]).size).toBe(3)
  /* 別的領域先用自己的顏色，不會被前面的課拿走 */
  const other = inDomain('UI/UX 設計').slice(0, 1)
  expect(colors([...inDomain('前端開發'), ...other])[3]).toBe(colors(other)[0])
  expect(colors([{ id: 1, color: '#123456' }, { id: 2 }])).toEqual(['#123456', first])
})
