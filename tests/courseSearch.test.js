import { expect, test } from 'vitest'
import { courses, levelRank } from '../src/data/courses.js'
import { domains, topicOf } from '../src/data/domains.js'
import { SYNONYMS, searchCourses } from '../src/utils/courseSearch.js'

const find = (kw) => searchCourses(courses, kw)
const first = (kw) => find(kw).items[0]?.title

test('一般人的說法找得到課', () => {
  for (const kw of ['網頁設計', '寫程式', '不會程式', '零基礎', '資料分析', 'python 資料分析', '後端工程師', '接案', '轉職', 'react hooks', 'sql 入門', '便宜', '陳建宏']) {
    expect(find(kw).items.length, kw).toBeGreaterThan(0)
  }
})

test('對照表裡的每一種說法都對得到課', () => {
  for (const kw of Object.keys(SYNONYMS)) expect(find(kw).items.length, kw).toBeGreaterThan(0)
  /* 對照的字要真的出現在課程資料裡，課名改了就會在這裡發現 */
  for (const { same = [], near = [] } of Object.values(SYNONYMS)) {
    for (const word of [...same, ...near]) expect(find(word).items.length, word).toBeGreaterThan(0)
  }
})

test('網站上寫的領域、主題與職務，都搜得到對應的課', () => {
  for (const { label, topics } of domains) {
    expect(find(label).items.length, label).toBeGreaterThan(0)
    for (const topic of topics) {
      const own = courses.filter((c) => topicOf(c) === topic)
      const byTopic = find(topic.name).items
      expect(own.every((c) => byTopic.includes(c)), topic.name).toBe(true)
      for (const job of topic.jobs) {
        const items = find(job).items
        expect(own.every((c) => items.includes(c)), job).toBe(true)
        /* 對應這個職務的課排在最前面，從基礎開始 */
        expect(topicOf(items[0]).jobs, job).toContain(job)
        const matched = items.filter((c) => topicOf(c).jobs.includes(job)).map((c) => ['基礎', '進階', '實戰'].indexOf(c.level))
        expect(matched, job).toEqual([...matched].sort())
      }
    }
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

test('課名就有這個字的排最前面，而且從基礎開始列', () => {
  for (const kw of ['figma', 'react', 'vue', 'python', 'css', 'sql', '前端', '後端工程師']) expect(find(kw).items[0].level, kw).toBe('基礎')
  for (const kw of ['react', 'vue', 'css', 'figma']) {
    const named = courses.filter((c) => c.title.toLowerCase().includes(kw)).sort((a, b) => levelRank(a.level) - levelRank(b.level))
    expect(find(kw).items.slice(0, named.length).map((c) => c.level), kw).toEqual(named.map((c) => c.level))
    expect(find(kw).items.slice(0, named.length).every((c) => named.includes(c)), kw).toBe(true)
  }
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
  expect(find('免費').note).toBe('目前沒有免費的課程。只列出NT$1,000 以下的課程。')
})

test('沒有的東西就是沒有', () => {
  expect(find('不存在的課程').items).toEqual([])
  expect(find('料理').items).toEqual([])
  expect(find('   ').items).toHaveLength(courses.length)
})
