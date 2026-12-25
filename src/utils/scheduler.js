/** 自動排課（純函式）：把未完成的章節依優先順序填進每週可用時段 */
import { slotTime } from './week.js'

/* 每格容許 5% 超出，讓剛好略長的章節組合仍放得進同一格 */
const TOLERANCE = 1.05
const MAX_WEEKS = 52

/** 一個時段顯示的章節：單章寫章名，連著幾章寫單元名稱 */
export function describeLessons(lessons) {
  const first = lessons[0]
  const last = lessons.at(-1)
  return first === last
    ? { chapter: `${first.label} ${first.title}`, section: first.label }
    : { chapter: `${first.label} ~ ${last.label} ${first.moduleTitle}`, section: `${first.label}~${last.label}` }
}

/** 把章節依序裝進時段；一格可放多個短章節。hours 是每一格的長度（小時） */
export function packLessons(lessons, hours = 1) {
  const limit = hours * 3600 * TOLERANCE
  const slots = []
  let seconds = 0
  for (const lesson of lessons) {
    if (!slots.length || seconds + lesson.seconds > limit) {
      slots.push([])
      seconds = 0
    }
    slots.at(-1).push(lesson)
    seconds += lesson.seconds
  }
  return slots.map((group) => ({ lessonNos: group.map((l) => l.no), ...describeLessons(group) }))
}

const inTime = (a, b) => a.weekOffset - b.weekOffset || a.dayIdx - b.dayIdx || a.startHour - b.startHour
/** 依時間先後排好（不更動原本的陣列） */
export const byTime = (slots) => [...slots].sort(inTime)

/** 兩個時段有沒有重疊；沒有寫長度的以 1 小時計 */
export const overlaps = (a, b) => a.weekOffset === b.weekOffset && a.dayIdx === b.dayIdx
  && a.startHour < b.startHour + (b.span || 1) && b.startHour < a.startHour + (a.span || 1)

/**
 * 依序把內容放進時段。
 * slots 依時間先後；有 courseId 的是使用者自己挪過去的，留給那門課，其餘照優先順序往下排。
 * courses 是 [{ id, packs }]，依優先順序。
 */
export function fillSlots(slots, courses) {
  const queue = new Map(courses.map((c) => [c.id, [...c.packs]]))
  const reserved = new Map(courses.map((c) => [c.id, slots.filter((s) => s.courseId === c.id).length]))
  let left = courses.reduce((n, c) => n + c.packs.length, 0)
  const blocks = []
  for (const { courseId, ...slot } of slots) {
    if (!left) break
    if (courseId) reserved.set(courseId, reserved.get(courseId) - 1)
    const id = courseId ?? courses.find((c) => queue.get(c.id).length > reserved.get(c.id))?.id
    const pack = queue.get(id)?.shift()
    if (!pack) continue
    left--
    blocks.push({ courseId: id, ...pack, ...slot, ...(courseId && { pinned: true }) })
  }
  return { blocks, unplaced: left }
}

/**
 * @param {Array<{id:number, lessons:Array}>} courses 已依優先順序排好的課程與未完成章節
 * @param {Array<Object<number, boolean>>} availability availability[星期 0–6][小時] = 是否可用
 * @param {Array<{weekOffset,dayIdx,startHour}>} blocked 使用者封鎖的時段
 * @param {Array<{weekOffset,dayIdx,startHour,courseId}>} pins 使用者自己挪過去的時段，不受每週可用時間限制
 * @param {number} span 每一格的長度（小時）
 * @param {Date} startDate 第一週的週一
 * @param {Date} now 早於此刻的時段不排
 * @returns {{ blocks: Array, unplaced: number }} unplaced：超過上限週數而排不進去的時段數
 */
export function buildSchedule({ courses, availability, blocked = [], pins = [], span = 1, startDate, now }) {
  const packed = courses.map((c) => ({ id: c.id, packs: packLessons(c.lessons, span) }))
  const kept = pins.filter((p) => packed.some((c) => c.id === p.courseId && c.packs.length) && slotTime(startDate, p) >= now).map((p) => ({ ...p, span }))
  const closed = [...blocked, ...kept]
  const week = availability.flatMap((day, dayIdx) => Object.keys(day).map(Number).filter((h) => day[h]).map((startHour) => ({ dayIdx, startHour, span })))
  const slots = [...kept]
  for (let weekOffset = 0; weekOffset < MAX_WEEKS; weekOffset++) {
    for (const s of week) {
      const slot = { ...s, weekOffset }
      if (slotTime(startDate, slot) >= now && !closed.some((c) => overlaps(slot, { span, ...c }))) slots.push(slot)
    }
  }
  return fillSlots(byTime(slots), packed)
}

/** 重新編輯舊課表時，時段跟著換算到新的起始週；已經過去的週次捨棄 */
export const shiftSlots = (slots, weeks) =>
  slots.map((s) => ({ ...s, weekOffset: s.weekOffset - weeks })).filter((s) => s.weekOffset >= 0)
