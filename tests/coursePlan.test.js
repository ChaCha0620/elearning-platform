import { expect, test } from 'vitest'
import { createDemoLearning, createDemoPlan } from '../src/data/demoLearning.js'
import { getLessons } from '../src/data/curriculum.js'
import { blockStart } from '../src/utils/agenda.js'

test('示範帳號的課表只排還沒完成的章節，而且都在現在之後', () => {
  const now = new Date(2026, 11, 23, 12)
  const plan = createDemoPlan(now)
  const { completions } = createDemoLearning(now)
  expect(plan.startDate).toBe('2026-12-21')
  expect(plan.blocks[0]).toMatchObject({ courseId: 12, title: 'Figma 介面設計入門', timeRange: '19:00–20:00', dayIdx: 3 })
  for (const b of plan.blocks) {
    expect(blockStart(plan, b) > now).toBe(true)
    expect(b.lessonNos.some((no) => completions[b.courseId]?.[no])).toBe(false)
  }
  const left = plan.savedSelectedCourseIds.reduce((n, id) => n + getLessons(id).length - Object.keys(completions[id]).length, 0)
  expect(plan.blocks.flatMap((b) => b.lessonNos)).toHaveLength(left)
})
