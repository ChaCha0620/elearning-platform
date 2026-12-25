import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { icons } from '../src/assets/icons.js'

/* 圖示要先用 tools/icons/build.mjs 做進 icons.js 才畫得出來；寫錯名稱畫面上只會是一塊空白，所以在這裡擋下來 */
test('程式裡寫到的圖示都存在', () => {
  const files = readdirSync('src', { recursive: true }).filter((f) => /\.(vue|js)$/.test(f) && !f.endsWith('icons.js'))
  const missing = files.flatMap((f) => {
    const text = readFileSync(`src/${f}`, 'utf8')
    const names = [/<AppIcon[^>]*?\sname="([a-z0-9-]+)"/g, /\bicon: '([a-z0-9-]+)'/g, /\sicon="([a-z0-9-]+)"/g].flatMap((re) => [...text.matchAll(re)].map((m) => m[1]))
    /* :name="條件 ? 'check' : 'x'"：比較用的字串不是圖示 */
    for (const [, code] of text.matchAll(/<AppIcon[^>]*?\s:name="([^"]+)"/g)) names.push(...[...code.replace(/[!=]== '[^']*'/g, '').matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]))
    return names.filter((n) => !icons[n]).map((n) => `${f}：${n}`)
  })
  expect(files.length).toBeGreaterThan(100)
  expect(missing).toEqual([])
})
