/** 把課程排成課表：未完成的章節放進可用時段，並附上顯示用的課名與時間 */
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { getDomain } from '../data/domains.js'
import { inOrder } from './fit.js'
import { buildSchedule, shiftSlots } from './scheduler.js'
import { mondayOf, parseDateKey, slotTime, toDateKey, weeksBetween } from './week.js'

export const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']
/** 整天都可以排課。凌晨與清晨平常收起來，輪班或習慣熬夜的人再展開 */
export const HOURS = Array.from({ length: 24 }, (_, i) => i)
export const DAY_END = 24
export const NIGHT_END = 7
export const isNight = (h) => h < NIGHT_END
export const emptyWeek = () => WEEKDAYS.map(() => Object.fromEntries(HOURS.map((h) => [h, false])))
/** 19.5 → 19:30 */
export const clock = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`
export const rangeOf = (startHour, span) => `${clock(startHour)}–${clock(startHour + span)}`

/* 每個領域先用自己的顏色（和封面同色系），白字在上面都看得清楚 */
const homeColors = { frontendDev: '#3672B5', uiuxDesign: '#7C3AED', backendDev: '#0B7A5B', dataScience: '#4F5BEB', graphicDesign: '#BE185D', productStrategy: '#B8500B' }
const palette = [...Object.values(homeColors), '#0E7490', '#1B3A5C']
/** 每門課在課表上固定一個顏色：已經有的沿用，接著是領域的顏色，被同領域的課拿走了就換還沒用到的 */
export function withColors(courses) {
  const used = new Set(courses.map((c) => c.color))
  const own = courses.map((c) => {
    const home = homeColors[getDomain(getCourse(c.id).category).key]
    if (c.color || used.has(home)) return c.color
    used.add(home)
    return home
  })
  const free = palette.filter((color) => !used.has(color))
  return courses.map((c, i) => ({ ...c, color: own[i] || free.shift() || '#555555' }))
}

/** 排課的預設順序：上到一半的先上完，其餘由基礎到實戰 */
export const studyOrder = (courses) => [
  ...inOrder(courses.filter((c) => c.status === 'in-progress')),
  ...inOrder(courses.filter((c) => c.status === 'not-started'))
]

/** 補上顯示用的課名與時間 */
export const labelBlock = (b) => ({ ...b, title: getCourse(b.courseId).title, timeRange: rangeOf(b.startHour, b.span) })

/** courseIds 依優先順序排好；isDone(courseId, lessonNo) 回傳該章節是否已完成。其餘參數見 buildSchedule */
export function planCourses({ courseIds, isDone, ...options }) {
  const { blocks, unplaced } = buildSchedule({
    courses: courseIds.map((id) => ({ id, lessons: getLessons(id).filter((l) => !isDone(id, l.no)) })),
    ...options
  })
  return { unplaced, blocks: blocks.map(labelBlock) }
}

/** 從存好的課表取出排課設定，並把時段換算到本週 */
export function settingsOf(plan, now = new Date()) {
  const startDate = mondayOf(now)
  const weeks = weeksBetween(parseDateKey(plan.startDate), startDate)
  return {
    startDate,
    span: plan.span,
    courseIds: [...plan.savedSelectedCourseIds],
    availability: emptyWeek().map((day, d) => ({ ...day, ...plan.savedTimeSlots[d] })),
    blocked: shiftSlots(plan.savedBlockedSlots, weeks),
    pins: shiftSlots(plan.blocks.filter((b) => b.pinned).map(({ courseId, weekOffset, dayIdx, startHour }) => ({ courseId, weekOffset, dayIdx, startHour })), weeks)
  }
}

/**
 * 組成要存起來的課表。
 * previous 是原本的課表：這一週已經上完的時段會留著，重新排課後才看得到整週的樣子
 */
export function makePlan({ startDate, span, courseIds, availability, blocked, blocks }, { previous = null, colorOf = () => undefined, isDone, now = new Date() } = {}) {
  const weeks = previous ? weeksBetween(parseDateKey(previous.startDate), startDate) : 0
  const finished = (previous?.blocks || [])
    .map((b) => ({ ...b, weekOffset: b.weekOffset - weeks }))
    .filter((b) => b.weekOffset === 0 && slotTime(startDate, b) < now && b.lessonNos.every((no) => isDone(b.courseId, no)))
  const ids = [...new Set([...courseIds, ...finished.map((b) => b.courseId)])]
  return {
    startDate: toDateKey(startDate),
    span,
    weeklyHours: availability.reduce((n, day) => n + Object.values(day).filter(Boolean).length, 0) * span,
    courses: withColors(ids.map((id) => ({ id, title: getCourse(id).title, color: previous?.courses.find((c) => c.id === id)?.color ?? colorOf(id) }))),
    blocks: [...finished, ...blocks],
    savedTimeSlots: availability,
    savedSelectedCourseIds: courseIds,
    savedBlockedSlots: blocked
  }
}

/** 從現在重新排一次：沿用存好的時段、課程與順序，只排還沒上完的章節 */
export function replan(plan, { isDone, now = new Date() }) {
  const settings = settingsOf(plan, now)
  const { blocks } = planCourses({ ...settings, isDone, now })
  return makePlan({ ...settings, blocks }, { previous: plan, isDone, now })
}
