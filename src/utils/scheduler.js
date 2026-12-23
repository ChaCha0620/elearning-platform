/** 自動排課（純函式）：把未完成的章節依優先順序填進每週可用時段 */
import { addDays } from './week.js'

/* 每格 1 小時，容許 5% 超出，讓剛好略長的章節組合仍放得進同一格 */
const SLOT_SECONDS = 3600 * 1.05
const MAX_WEEKS = 52

/** 把章節依序裝進 1 小時的時段；一格可放多個短章節 */
export function packLessons(lessons) {
  const slots = []
  let seconds = 0
  for (const lesson of lessons) {
    if (!slots.length || seconds + lesson.seconds > SLOT_SECONDS) {
      slots.push([])
      seconds = 0
    }
    slots.at(-1).push(lesson)
    seconds += lesson.seconds
  }
  return slots.map((group) => {
    const first = group[0]
    const last = group.at(-1)
    return {
      lessonNos: group.map((l) => l.no),
      chapter: first === last ? `${first.label} ${first.title}` : `${first.label} ~ ${last.label} ${first.moduleTitle}`,
      section: first === last ? first.label : `${first.label}~${last.label}`
    }
  })
}

/**
 * @param {Array<{id:number, lessons:Array}>} courses 已依優先順序排好的課程與未完成章節
 * @param {Array<Object<number, boolean>>} availability availability[星期 0–6][小時] = 是否可用
 * @param {Array<{dayIdx,hour,weekOffset}>} blocked 使用者封鎖的時段
 * @param {Date} startDate 第一週的週一
 * @param {Date} now 早於此刻的時段不排
 * @returns {{ blocks: Array, unplaced: number }} unplaced：超過上限週數而排不進去的時段數
 */
export function buildSchedule({ courses, availability, blocked = [], startDate, now }) {
  const queue = courses.flatMap((c) => packLessons(c.lessons).map((s) => ({ courseId: c.id, ...s })))
  const week = availability.flatMap((day, dayIdx) =>
    Object.keys(day).map(Number).filter((h) => day[h]).sort((a, b) => a - b).map((hour) => ({ dayIdx, hour }))
  )
  const blockedKeys = new Set(blocked.map((s) => `${s.weekOffset}-${s.dayIdx}-${s.hour}`))
  const blocks = []
  if (!week.length) return { blocks, unplaced: queue.length }

  for (let weekOffset = 0; weekOffset < MAX_WEEKS && blocks.length < queue.length; weekOffset++) {
    for (const { dayIdx, hour } of week) {
      if (blocks.length === queue.length) break
      if (blockedKeys.has(`${weekOffset}-${dayIdx}-${hour}`)) continue
      const at = addDays(startDate, weekOffset * 7 + dayIdx)
      at.setHours(hour)
      if (at < now) continue
      blocks.push({ ...queue[blocks.length], dayIdx, startHour: hour, span: 1, weekOffset })
    }
  }
  return { blocks, unplaced: queue.length - blocks.length }
}

/** 重新編輯舊課表時，封鎖時段跟著換算到新的起始週；已經過去的週次捨棄 */
export function shiftBlocked(blocked, weeks) {
  return blocked
    .map((s) => ({ ...s, weekOffset: s.weekOffset - weeks }))
    .filter((s) => s.weekOffset >= 0)
}
