/** 微調已經排好的課表（純函式）：只改這一次，每週的可用時間不變。回傳新的課表，不更動原本的 */
import { blockStart } from './agenda.js'
import { DAY_END, HOURS, rangeOf } from './coursePlan.js'
import { byTime, fillSlots, overlaps } from './scheduler.js'
import { parseDateKey, slotTime } from './week.js'

export const slotOf = ({ weekOffset, dayIdx, startHour }) => ({ weekOffset, dayIdx, startHour })
export const sameSlot = (a, b) => a.weekOffset === b.weekOffset && a.dayIdx === b.dayIdx && a.startHour === b.startHour
/** 畫面上找得到那一格的識別碼 */
export const slotId = (s) => `${s.weekOffset}-${s.dayIdx}-${s.startHour}`
const contentOf = ({ lessonNos, chapter, section }) => ({ lessonNos, chapter, section })
const place = (block, slot) => ({ ...block, ...slotOf(slot), timeRange: rangeOf(slot.startHour, block.span) })

/** 能不能把 block 挪到 to。那裡已經有另一門課時，swap 是會互換的那一格 */
export function checkMove(plan, block, to, now = new Date()) {
  const target = { ...slotOf(to), span: block.span }
  if (target.startHour < HOURS[0] || target.startHour + block.span > DAY_END) return { ok: false, reason: '只能排在 07:00 到 24:00 之間' }
  if (blockStart(plan, target) <= now) return { ok: false, reason: '這個時間已經過了' }
  const hits = plan.blocks.filter((b) => !sameSlot(b, block) && overlaps(b, target))
  if (!hits.length) return { ok: true }
  const [swap] = hits
  if (hits.length > 1) return { ok: false, reason: '這段時間跨到兩堂課，換個時間試試' }
  if (swap.courseId === block.courseId) return { ok: false, reason: '同一門課照章節順序上，不用互換' }
  if (blockStart(plan, block) <= now) return { ok: false, reason: `這個時間已經有「${swap.title}」` }
  return { ok: true, swap }
}

/* 同一門課的章節要照順序上：時段變了，就依時間先後重新分配還沒上完的章節 */
function resequence(blocks, courseId, isDone) {
  const waiting = blocks.filter((b) => b.courseId === courseId && !b.lessonNos.every((no) => isDone(courseId, no)))
  const contents = waiting.map(contentOf).sort((a, b) => a.lessonNos[0] - b.lessonNos[0])
  const next = new Map(byTime(waiting).map((b, i) => [b, contents[i]]))
  return blocks.map((b) => ({ ...b, ...next.get(b) }))
}

/** 把一格挪到別的時間；那裡有別門課就互換。先用 checkMove 確認可以挪 */
export function moveBlock(plan, block, to, { isDone, now = new Date() }) {
  const { swap } = checkMove(plan, block, to, now)
  const target = swap ? slotOf(swap) : slotOf(to)
  let blocks = plan.blocks.map((b) => {
    if (sameSlot(b, block)) return { ...place(b, target), pinned: true }
    if (swap && sameSlot(b, swap)) return { ...place(b, block), pinned: true }
    return b
  })
  for (const id of new Set([block.courseId, swap?.courseId].filter(Boolean))) blocks = resequence(blocks, id, isDone)

  /* 記住空出來的時段，之後重新排課才不會又排回去 */
  const span = block.span
  const blocked = plan.savedBlockedSlots.filter((s) => !overlaps({ span, ...s }, { ...target, span }))
  if (!swap && !overlaps(block, { ...target, span })) blocked.push(slotOf(block))
  return { ...plan, blocks: byTime(blocks), savedBlockedSlots: blocked }
}

/** 這一格沒空：空下來，後面還沒上的依序往後一格 */
export function postponeBlock(plan, block, { isDone, now = new Date() }) {
  const monday = parseDateKey(plan.startDate)
  const isWaiting = (b) => !b.lessonNos.every((no) => isDone(b.courseId, no)) && slotTime(monday, b) > now
  const later = byTime(plan.blocks.filter((b) => !sameSlot(b, block) && isWaiting(b) && blockStart(plan, b) > blockStart(plan, block)))
  const rest = plan.blocks.filter((b) => !sameSlot(b, block) && !later.includes(b))
  const blocked = [...plan.savedBlockedSlots, slotOf(block)]

  const slots = later.map((b) => ({ ...slotOf(b), span: b.span, ...(b.pinned && { courseId: b.courseId }) }))
  slots.push(nextFree(plan, block, blocked, now))
  const moving = [block, ...later]
  const courses = plan.courses.map((c) => ({
    id: c.id, packs: moving.filter((b) => b.courseId === c.id).sort((a, b) => a.lessonNos[0] - b.lessonNos[0]).map((b) => ({ ...contentOf(b), title: b.title }))
  }))
  const { blocks } = fillSlots(byTime(slots), courses)
  return {
    ...plan, savedBlockedSlots: blocked,
    blocks: byTime([...rest, ...blocks.map((b) => ({ ...b, timeRange: rangeOf(b.startHour, b.span) }))])
  }
}

/* 整份課表最後一格之後，下一個每週可用、而且沒有封鎖的時段 */
function nextFree(plan, { span, weekOffset, dayIdx, startHour }, blocked, now) {
  const last = byTime(plan.blocks).at(-1)
  const week = plan.savedTimeSlots.flatMap((day, d) => Object.keys(day).map(Number).filter((h) => day[h]).map((h) => ({ dayIdx: d, startHour: h, span })))
  const monday = parseDateKey(plan.startDate)
  const isLater = (s) => slotTime(monday, s) > now && slotTime(monday, s) > slotTime(monday, last)
  const taken = [...plan.blocks, ...blocked.map((b) => ({ span, ...b }))]
  for (let w = last.weekOffset; w < last.weekOffset + 60; w++) {
    const free = byTime(week.map((s) => ({ ...s, weekOffset: w }))).find((s) => isLater(s) && !taken.some((t) => overlaps(s, t)))
    if (free) return free
  }
  return { weekOffset: last.weekOffset + 1, dayIdx, startHour, span }
}
