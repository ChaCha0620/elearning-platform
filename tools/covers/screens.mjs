/** 把 ui.mjs 的畫面輸出成 PNG，給 screens.py 貼進照片。node tools/covers/screens.mjs <輸出資料夾> [名稱…] */
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { ui } from './ui.mjs'

const here = dirname(fileURLToPath(import.meta.url)), [dir = '.build/ui', ...names] = process.argv.slice(2), out = resolve(dir)
const modules = process.env.VENDOR || join(here, 'vendor/node_modules'), { chromium } = createRequire(join(modules, '../_'))('playwright')
const tile = (kind, i = 0) => pathToFileURL([`${kind}-${i}`, kind].map((n) => join(here, 'tiles', n + '.webp')).find(existsSync) || join(here, 'tiles/none.webp')).href
const css = [['noto-sans-tc', 500], ['noto-sans-tc', 700], ['noto-sans-tc', 900], ['noto-serif-tc', 500], ['noto-serif-tc', 700], ['noto-serif-tc', 900], ['montserrat', 500], ['montserrat', 700], ['montserrat', 900]]
  .map(([n, w]) => `<link rel="stylesheet" href="${pathToFileURL(join(modules, '@fontsource', n, w + '.css'))}">`).join('')

mkdirSync(out, { recursive: true })
const browser = await chromium.launch(), todo = names.length ? names : Object.keys(ui)
await Promise.all([0, 1, 2].map(async () => {
  for (let name; (name = todo.shift());) {
    const [width, height] = ui[name].size, page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.5 }), file = join(out, `.${name}.html`)
    writeFileSync(file, `<!doctype html><meta charset="utf-8">${css}<style>*{box-sizing:border-box;margin:0}body{width:${width}px;height:${height}px;overflow:hidden;color:#10233D}i{font-style:normal}</style>${ui[name].html(tile)}`)
    await page.goto(pathToFileURL(file).href); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150)
    await page.screenshot({ path: join(out, name + '.png') }); await page.close(); rmSync(file)
  }
}))
await browser.close()
