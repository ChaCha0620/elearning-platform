import { expect, test } from 'vitest'
import { createTrail, placeName } from '../src/utils/trail.js'

const at = (prefix) => (path) => (path.startsWith(prefix) ? { path } : null)

test('返回最近一個符合的頁，並知道要退幾筆', () => {
  const trail = createTrail()
  trail.visit(0, '/')
  trail.visit(1, '/search?q=react')
  trail.visit(2, '/course/5')
  trail.visit(3, '/course/6')
  expect(trail.find(3, at('/search'))).toEqual({ path: '/search?q=react', steps: -2 })
  expect(trail.find(1, at('/search'))).toBeNull()
  expect(trail.find(3, at('/instructors'))).toBeNull()
})

test('退回去再走別的路，用的是新的紀錄', () => {
  const trail = createTrail()
  trail.visit(0, '/')
  trail.visit(1, '/search?q=react')
  trail.visit(0, '/')
  trail.visit(1, '/instructors')
  trail.visit(2, '/instructors/lin')
  expect(trail.find(2, at('/instructors'))).toEqual({ path: '/instructors', steps: -1 })
  expect(trail.find(2, at('/search'))).toBeNull()
})

test('重新整理後只剩上一頁的紀錄；直接打開網址就沒有', () => {
  const trail = createTrail()
  trail.visit(4, '/course/5', '/search?q=css')
  expect(trail.find(4, at('/search'))).toEqual({ path: '/search?q=css', steps: -1 })
  expect(createTrail().find(0, at('/'))).toBeNull()
})

test('返回鈕寫得出要回到哪裡', () => {
  const name = (name, query = {}, title = '標題') => placeName({ name, query, meta: { title } })
  expect(name('home')).toBe('首頁')
  expect(name('home', { quiz: '1' })).toBe('測驗結果')
  expect(name('search', { q: 'react' })).toBe('搜尋結果')
  expect(name('search', { by: 'gap' })).toBe('能力缺口')
  expect(name('search', { domain: '前端開發' })).toBe('前端開發')
  expect(name('search', {}, '探索課程')).toBe('探索課程')
  expect(name('schedule', {}, '我的課表')).toBe('我的課表')
})
