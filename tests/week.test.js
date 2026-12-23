import { describe, expect, it } from 'vitest'
import { addDays, isoWeek, mondayOf, parseDateKey, toDateKey, weeksBetween } from '../src/utils/week.js'

const key = (y, m, d) => toDateKey(mondayOf(new Date(y, m - 1, d, 23, 30)))

describe('week', () => {
  it('以週一為一週的開始，週日屬於前一個週一', () => {
    expect(key(2026, 3, 30)).toBe('2026-03-30')
    expect(key(2026, 4, 5)).toBe('2026-03-30')
    expect(key(2026, 4, 6)).toBe('2026-04-06')
  })

  it('跨年時日期與週次正確', () => {
    expect(key(2027, 1, 1)).toBe('2026-12-28')
    expect(isoWeek(new Date(2027, 0, 1))).toEqual({ year: 2026, week: 53 })
    expect(isoWeek(new Date(2024, 11, 30))).toEqual({ year: 2025, week: 1 })
    expect(isoWeek(new Date(2026, 2, 30))).toEqual({ year: 2026, week: 14 })
  })

  it('計算相差週數，不受同一週內的星期影響', () => {
    const start = parseDateKey('2026-03-30')
    expect(weeksBetween(start, addDays(start, 6))).toBe(0)
    expect(weeksBetween(start, addDays(start, 7))).toBe(1)
    expect(weeksBetween(start, addDays(start, -1))).toBe(-1)
  })
})
