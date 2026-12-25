import { expect, test } from 'vitest'
import { duration, keepUnits, spaced } from '../src/utils/format.js'

test('中文後面接英文開頭的名稱時留一個空格', () => {
  expect(`你在${spaced('UI/UX 設計')}的程度`).toBe('你在 UI/UX 設計的程度')
  expect(`你在${spaced('前端開發')}的程度`).toBe('你在前端開發的程度')
})

test('數字和單位之間不能換行，看起來和原本一樣', () => {
  const text = keepUnits('每次 30 分鐘、1 門 95 折、NT$100')
  expect(text).not.toMatch(/\d (分|門|折)/)
  expect(text.replaceAll('\u00a0', ' ').replaceAll('\u2060', '')).toBe('每次 30 分鐘、1 門 95 折、NT$100')
})

test('不到一小時的時數改用分鐘', () => {
  expect(duration(0.5)).toBe('30 分鐘')
  expect(duration(2.25)).toBe('2.3 小時')
})
