import { expect, test } from 'vitest'
import { courses } from '../src/data/courses.js'
import { searchCourses } from '../src/utils/courseSearch.js'

const find = (kw) => searchCourses(courses, kw)
const first = (kw) => find(kw).items[0]?.title

test('一般人的說法找得到課', () => {
  for (const kw of ['網頁設計', '寫程式', '不會程式', '零基礎', '資料分析', 'python 資料分析', '後端工程師', '接案', '轉職', 'react hooks', 'sql 入門', '便宜', '陳建宏']) {
    expect(find(kw).items.length, kw).toBeGreaterThan(0)
  }
})

test('縮寫排第一的是那個主題', () => {
  expect(first('js')).toContain('JavaScript')
  expect(first('JS')).toContain('JavaScript')
  expect(first('ps')).toContain('Photoshop')
  expect(first('ai')).toContain('AI')
  expect(first('css')).toContain('CSS')
  expect(first('vue')).toContain('Vue')
  expect(first('python')).toContain('Python')
})

test('英文不比對字中間：ux 不會命中 Nuxt、ui 不會命中 build', () => {
  expect(find('ux').items.every((c) => !/nuxt/i.test(c.title))).toBe(true)
  expect(find('ux').items[0].category).toBe('UI/UX 設計')
  expect(find('ui').items[0].category).toBe('UI/UX 設計')
})

test('打錯字會改用最接近的字，並說明', () => {
  const { items, note } = find('javascirpt')
  expect(items[0].title).toContain('JavaScript')
  expect(note).toContain('javascript')
})

test('多個字詞要同時符合；沒有就列出部分符合並說明', () => {
  expect(find('python 資料分析').items.every((c) => c.categoryLabel === '資料科學')).toBe(true)
  const { items, note } = find('figma docker')
  expect(items.length).toBeGreaterThan(0)
  expect(note).toContain('部分符合')
})

test('「入門」「便宜」是條件，不是主題', () => {
  expect(first('sql 入門')).toContain('SQL')
  expect(find('便宜').items.every((c) => c.priceValue < 1000)).toBe(true)
})

test('沒有的東西就是沒有', () => {
  expect(find('不存在的課程').items).toEqual([])
  expect(find('料理').items).toEqual([])
  expect(find('   ').items).toHaveLength(courses.length)
})
