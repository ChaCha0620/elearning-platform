/** 課表相關的純函式：今日待辦、上完的日期、匯出行事曆 */
import { parseDateKey, slotTime, studyDay, toDateKey } from './week.js'

export const blockStart = (plan, block) => slotTime(parseDateKey(plan.startDate), block)
/** 屬於哪一個學習日：00:00 的課算在前一晚 */
const dayOf = (at) => toDateKey(studyDay(at))
const blockEnd = (plan, block) => new Date(blockStart(plan, block).getTime() + block.span * 3600000)

const isDone = (block, learning) => block.lessonNos.every((no) => learning.isLessonDone(block.courseId, no))

/** 點課表時要打開的章節：該時段第一個未完成的章節 */
export const blockLesson = (block, learning) =>
  block.lessonNos.find((no) => !learning.isLessonDone(block.courseId, no)) ?? block.lessonNos[0]

/** 課表上第一個還沒上完的時段 */
export const nextBlock = (plan, learning) => plan?.blocks.find((b) => learning.isOwned(b.courseId) && !isDone(b, learning))

/** 時間已過、章節卻還沒完成的時段 */
export function getMissed(plan, learning, now = new Date()) {
  return (plan?.blocks || []).filter((b) => blockEnd(plan, b) < now && learning.isOwned(b.courseId) && !isDone(b, learning))
}

/** 明天以後、但章節已經提前上完的時段；後面要有課可以往前移才算（自己挪過的位置不會動） */
export function getAhead(plan, learning, now = new Date()) {
  const later = (plan?.blocks || []).filter((b) => dayOf(blockStart(plan, b)) > dayOf(now) && learning.isOwned(b.courseId))
  const last = later.findLastIndex((b) => !b.pinned && !isDone(b, learning))
  return later.slice(0, last + 1).filter((b) => isDone(b, learning))
}

/** 某門課照課表會在哪一天上完；已經上完、沒排進課表，或有錯過的時段（排定的日期已經不準）就回傳 null */
export function finishOf(plan, courseId, learning, now = new Date()) {
  const ends = (plan?.blocks || []).filter((b) => b.courseId === courseId && !isDone(b, learning)).map((b) => blockEnd(plan, b))
  /* 上到 24:00 的課，日期是當天不是隔天 */
  return ends.length && ends.every((end) => end > now) ? new Date(Math.max(...ends) - 1) : null
}

/** 今天的時段（包含今晚過了午夜的）；今天沒有排課時，回傳接下來最近的 3 個未完成時段。tonight 是和現在隔著午夜的時段 */
export function getAgenda(plan, learning, now = new Date()) {
  const view = (b) => {
    const at = blockStart(plan, b)
    return {
      ...b, key: at.toISOString(), done: isDone(b, learning), lessonNo: blockLesson(b, learning),
      dateLabel: `${at.getMonth() + 1}/${at.getDate()}`,
      tonight: dayOf(at) === dayOf(now) && toDateKey(at) !== toDateKey(now)
    }
  }
  const blocks = (plan?.blocks || []).filter((b) => learning.isOwned(b.courseId))
    .sort((a, b) => blockStart(plan, a) - blockStart(plan, b))
  const todays = blocks.filter((b) => dayOf(blockStart(plan, b)) === dayOf(now))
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
    return [
      'BEGIN:VEVENT', `UID:${icsTime(start)}-${b.courseId}@xueyidian`, `DTSTAMP:${stamp}`,
      `DTSTART:${icsTime(start)}`, `DTEND:${icsTime(blockEnd(plan, b))}`,
      `SUMMARY:${icsText(plan.courses.find((c) => c.id === b.courseId)?.title || b.title)}`,
      `DESCRIPTION:${icsText(b.chapter)}`, 'END:VEVENT'
    ].join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//xueyidian//schedule//ZH-TW', ...events, 'END:VCALENDAR', ''].join('\r\n')
}
