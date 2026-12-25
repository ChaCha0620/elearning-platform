/** 以週一為起點的日期工具；課表的起始日以本地日期字串 'YYYY-MM-DD' 保存 */

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function mondayOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return addDays(d, -((d.getDay() + 6) % 7))
}

/** 學習日：凌晨 4 點以前算前一天，熬夜上完的課才不會讓連續天數斷掉 */
export const studyDay = (at) => new Date(new Date(at).getTime() - 4 * 3600000)

export function toDateKey(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 兩個日期所在週相差幾週（b 比 a 晚為正） */
export function weeksBetween(a, b) {
  /* 用 round 吸收日光節約時間造成的一小時誤差 */
  return Math.round((mondayOf(b) - mondayOf(a)) / (7 * 86400000))
}

/** 課表的一格是什麼時候：monday 是第 0 週的週一，startHour 可以是半小時（19.5 → 19:30） */
export function slotTime(monday, { weekOffset, dayIdx, startHour }) {
  const at = addDays(monday, weekOffset * 7 + dayIdx)
  at.setHours(0, startHour * 60)
  return at
}

/** ISO 8601 週次與所屬年份（年初、年底的週次可能屬於相鄰年份） */
export function isoWeek(date) {
  const thursday = addDays(mondayOf(date), 3)
  const year = thursday.getFullYear()
  return { year, week: weeksBetween(new Date(year, 0, 4), thursday) + 1 }
}
