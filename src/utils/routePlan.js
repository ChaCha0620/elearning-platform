/** 首頁的路線試算（純函式）：目標職務＋目前程度＋每週時數 → 依序要上的課與抵達日期 */
import { bundles } from '../data/bundles.js'
import { courses, getCourse } from '../data/courses.js'
import { prerequisites } from '../data/prerequisites.js'
import { careerOptions } from './careerQuiz.js'
import { addDays } from './week.js'

const STAGES = ['基礎', '進階', '實戰']

export const routeLevels = [
  { value: 0, label: '從零開始' },
  { value: 1, label: '懂基礎' },
  { value: 2, label: '想直接做專案' }
]

/** 組合包的核心課程，補上最後一個專案需要、組合包卻沒有的先修課 */
function coreCourses(bundleId) {
  const ids = bundles.find((b) => b.id === bundleId).courses.map((c) => c.id)
  const all = new Set([...ids, ...(prerequisites[ids.at(-1)] || [])])
  return [...all].map(getCourse).sort((a, b) => STAGES.indexOf(a.level) - STAGES.indexOf(b.level) || a.id - b.id)
}

export function planRoute({ career, level = 0, hoursPerWeek = 5, now = new Date() }) {
  const { bundleId, domain } = careerOptions.find((c) => c.key === career)
  const core = coreCourses(bundleId)
  let picked = core.filter((c) => STAGES.indexOf(c.level) >= level)
  /* 直接做專案的人只剩一門課，補上同領域的其他實戰課 */
  if (level === 2) {
    picked = [...picked, ...courses.filter((c) => c.category === domain && c.level === '實戰' && !picked.includes(c))].slice(0, 3)
  }

  let hours = 0
  const stops = picked.map((course) => {
    const fromWeek = Math.floor(hours / hoursPerWeek) + 1
    hours += course.hours
    return { course, fromWeek, toWeek: Math.max(fromWeek, Math.ceil(hours / hoursPerWeek)) }
  })
  const weeks = stops.at(-1).toWeek
  return { stops, hours, weeks, arriveAt: addDays(now, weeks * 7) }
}
