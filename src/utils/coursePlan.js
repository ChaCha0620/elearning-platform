/** 把課程排成課表：未完成的章節放進可用時段，並附上顯示用的課名與時間 */
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { buildSchedule } from './scheduler.js'

export const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']
/** 可以排課的時間：07:00–24:00 */
export const HOURS = Array.from({ length: 17 }, (_, i) => i + 7)
export const emptyWeek = () => WEEKDAYS.map(() => Object.fromEntries(HOURS.map((h) => [h, false])))
export const clock = (h) => `${String(h).padStart(2, '0')}:00`

const palette = ['#1B3A5C', '#1A5C3A', '#7C3AED', '#B45309', '#0E7490', '#BE185D', '#3672B5']
/** 每門課在課表上固定一個顏色：已經有的沿用，其餘依序拿還沒用到的 */
export function withColors(courses) {
  const used = new Set(courses.map((c) => c.color))
  const free = palette.filter((color) => !used.has(color))
  return courses.map((c) => ({ ...c, color: c.color || free.shift() || '#555555' }))
}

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
