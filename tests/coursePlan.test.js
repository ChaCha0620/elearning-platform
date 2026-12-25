import { expect, test } from 'vitest'
import { getCourse } from '../src/data/courses.js'
import { createDemoLearning, createDemoPlan } from '../src/data/demoLearning.js'
import { getLessons } from '../src/data/curriculum.js'
import { blockStart } from '../src/utils/agenda.js'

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
