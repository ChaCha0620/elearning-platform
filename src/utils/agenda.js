/** 課表相關的純函式：今日待辦、匯出行事曆 */
import { addDays, parseDateKey, toDateKey } from './week.js'

export function blockStart(plan, block) {
  const at = addDays(parseDateKey(plan.startDate), block.weekOffset * 7 + block.dayIdx)
  at.setHours(block.startHour)
  return at
}

const isDone = (block, learning) => block.lessonNos.every((no) => learning.isLessonDone(block.courseId, no))

/** 點課表時要打開的章節：該時段第一個未完成的章節 */
export const blockLesson = (block, learning) =>
  block.lessonNos.find((no) => !learning.isLessonDone(block.courseId, no)) ?? block.lessonNos[0]

/** 時間已過、章節卻還沒完成的時段 */
export function getMissed(plan, learning, now = new Date()) {
  return (plan?.blocks || []).filter((b) => {
    const end = blockStart(plan, b)
    end.setHours(b.startHour + b.span)
    return end < now && learning.isOwned(b.courseId) && !isDone(b, learning)
  })
}

/** 今天的時段；今天沒有排課時，回傳接下來最近的 3 個未完成時段 */
export function getAgenda(plan, learning, now = new Date()) {
  const view = (b) => {
    const at = blockStart(plan, b)
    return {
      ...b, key: at.toISOString(), done: isDone(b, learning), lessonNo: blockLesson(b, learning),
      dateLabel: `${at.getMonth() + 1}/${at.getDate()}`
    }
  }
  const blocks = (plan?.blocks || []).filter((b) => learning.isOwned(b.courseId))
    .sort((a, b) => blockStart(plan, a) - blockStart(plan, b))
  const today = toDateKey(now)
  const todays = blocks.filter((b) => toDateKey(blockStart(plan, b)) === today)
  if (todays.length) return { isToday: true, items: todays.map(view) }
  const next = blocks.filter((b) => blockStart(plan, b) > now && !isDone(b, learning)).slice(0, 3)
  return { isToday: false, items: next.map(view) }
}

const pad = (n) => String(n).padStart(2, '0')
const icsTime = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
const icsText = (s) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')

/** 匯出成 .ics，可匯入 Google 日曆、Apple 行事曆。使用當地時間，不綁定時區 */
export function toICS(plan, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  const events = plan.blocks.map((b) => {
    const start = blockStart(plan, b)
    const end = new Date(start.getTime() + b.span * 3600000)
    return [
      'BEGIN:VEVENT', `UID:${icsTime(start)}-${b.courseId}@xueyidian`, `DTSTAMP:${stamp}`,
      `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(end)}`,
      `SUMMARY:${icsText(plan.courses.find((c) => c.id === b.courseId)?.title || b.title)}`,
      `DESCRIPTION:${icsText(b.chapter)}`, 'END:VEVENT'
    ].join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//xueyidian//schedule//ZH-TW', ...events, 'END:VCALENDAR', ''].join('\r\n')
}
