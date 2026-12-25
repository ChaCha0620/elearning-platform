import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { cats } from '../src/data/cats.js'

const source = readdirSync('src', { recursive: true }).filter((f) => /\.(vue|js)$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8'))
/* 不是單獨一種造型，而是同一隻貓的另一格或另一層 */
const frames = ['clap-close', 'dot-ball', 'dot-blink', 'polite-peek', 'pop-open']

test('每一隻貓都有圖，也沒有用不到的圖', () => {
  const files = readdirSync('public/art').filter((f) => f.startsWith('k-')).map((f) => f.slice(2, -5))
  expect(files.sort()).toEqual([...Object.keys(cats), ...frames].sort())
})

test('畫面上用到的貓都在名單裡，名單上的貓也都真的會出現', () => {
  const used = new Set(['dot', 'pop', ...source.flatMap((text) => [
    ...[...text.matchAll(/<CatArt[^>]*?\spose="([a-z]+)"/g)].map((m) => m[1]),
    ...[...text.matchAll(/<CatArt[^>]*?\s:pose="([^"]+)"/g)].flatMap((m) => [...m[1].replace(/[!=]== '[^']*'/g, '').matchAll(/'([a-z]+)'/g)].map((n) => n[1])),
    ...[...text.matchAll(/\b(?:cat|pose): '([a-z]+)'/g)].map((m) => m[1]),
    ...[...text.matchAll(/const poses = \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'([a-z]+)'/g)].map((n) => n[1])),
    ...[...text.matchAll(/v-for="p in \[([^\]]+)\]"[^>]*:pose="p"/g)].flatMap((m) => [...m[1].matchAll(/'([a-z]+)'/g)].map((n) => n[1]))
  ])])
  expect([...used].filter((n) => !cats[n])).toEqual([])
  expect(Object.keys(cats).filter((n) => !used.has(n))).toEqual([])
})
