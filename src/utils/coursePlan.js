/** 把課程排成課表：未完成的章節放進可用時段，並附上顯示用的課名與時間 */
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { buildSchedule } from './scheduler.js'

const clock = (h) => `${String(h).padStart(2, '0')}:00`

/** courseIds 依優先順序排好；isDone(courseId, lessonNo) 回傳該章節是否已完成。其餘參數見 buildSchedule */
export function planCourses({ courseIds, isDone, ...options }) {
  const { blocks, unplaced } = buildSchedule({
    courses: courseIds.map((id) => ({ id, lessons: getLessons(id).filter((l) => !isDone(id, l.no)) })),
    ...options
  })
  return {
    unplaced,
    blocks: blocks.map((b) => ({ ...b, title: getCourse(b.courseId).title, timeRange: `${clock(b.startHour)}–${clock(b.startHour + b.span)}` }))
  }
}
