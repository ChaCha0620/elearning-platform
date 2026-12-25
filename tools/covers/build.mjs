/**
 * 課程封面的排版：讀 public/covers/<id>-p.webp（沒有字的照片），產生
 *   <id>.webp 600×375、<id>-l.webp 1040×650   加上標題的封面
 *   <id>-s.webp 240×150                       縮圖：只取主體，小小一張也看得出是什麼
 *   src/data/coverMeta.js                     每張照片的主色與主體位置
 *
 *   npm i --prefix vendor simple-icons @fontsource/noto-sans-tc @fontsource/noto-serif-tc @fontsource/montserrat
 *   node tools/covers/build.mjs [課程 id …]
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { covers } from './covers.mjs'
import { logoLoader } from './logos.mjs'

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..')
const modules = process.env.VENDOR || join(here, 'vendor/node_modules')
const photos = process.env.PHOTOS || join(root, 'public/covers'), out = process.env.OUT || join(root, 'public/covers'), temp = join(here, '.build')
const ids = process.argv.slice(2).map(Number)
const { chromium } = createRequire(join(modules, '../_'))('playwright')
const logo = logoLoader(modules)
const focusFile = process.env.FOCUS || join(here, 'focus.json'), focus = existsSync(focusFile) ? JSON.parse(readFileSync(focusFile, 'utf8')) : {}
const photo = (id) => join(photos, `${id}-p.webp`)
const font = (name, weight) => `<link rel="stylesheet" href="${pathToFileURL(join(modules, '@fontsource', name, weight + '.css'))}">`

const css = `
*{box-sizing:border-box;margin:0}
body{width:1040px;height:650px;overflow:hidden}
.cover{position:relative;width:1040px;height:650px;overflow:hidden;background:rgb(var(--wall));color:var(--ink);font-family:Montserrat,'Noto Sans TC',sans-serif;-webkit-font-smoothing:antialiased}
.photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.scrim{position:absolute;inset:0;background:linear-gradient(var(--dir),rgb(var(--wall)/var(--k)) 0,rgb(var(--wall)/calc(var(--k)*.86)) var(--full),rgb(var(--wall)/0) var(--none))}
.text{position:absolute;top:0;bottom:0;left:56px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}
.right .text{left:auto;right:56px}
h1{font-weight:900;line-height:1.14;letter-spacing:-.025em;white-space:nowrap}
h1 span{display:block;width:max-content}
.hi{color:var(--hi)}
.logos{display:flex;gap:14px;margin-bottom:26px}
.logo{display:grid;place-items:center;width:70px;height:70px;border-radius:19px;box-shadow:0 12px 26px -12px rgb(0 0 0/.5)}
.logo svg{width:43px;height:43px}
.letter{font:900 36px/1 Montserrat;letter-spacing:-.04em}
.sub{margin-top:24px;font-weight:700;font-size:36px;line-height:1.4;letter-spacing:.01em;white-space:nowrap}
.dark h1{text-shadow:0 4px 26px rgb(0 0 0/.25)}
.extra{position:absolute;bottom:0;left:56px}
.right .extra{left:auto;right:56px}
.extra~.text{bottom:112px}
/* 標題在上、作品在下：標誌放大到和兩行標題一樣高，一句話說明放在最下面的桌面上 */
.top .text{inset:0;padding:30px 40px 20px;flex-flow:row wrap;justify-content:center;align-content:space-between;align-items:center;column-gap:34px}
.top .logos{margin:0}
.top .logo{width:176px;height:176px;border-radius:44px}
.top .logo svg{width:112px;height:112px}
.top .sub{flex-basis:100%;margin:0;text-align:center;font-size:32px}
.top .scrim{display:none}
/* 色塊：強調的那一行放在色塊上 */
.block .hi{background:var(--on);padding:.06em .2em .1em;margin:.1em 0 0 -.06em;border-radius:.12em}
.block h1{text-shadow:none!important}
/* 細線：科技、AI 類，字距放寬、上面有線 */
.line h1{letter-spacing:.01em}
.line .sub{border-top:3px solid var(--hi);padding-top:20px}
/* 明體：研究、編排、管理類 */
.serif{font-family:'Noto Serif TC',serif}
.serif h1{letter-spacing:0;line-height:1.2}
.serif .sub{font-family:'Noto Sans TC',sans-serif;font-weight:500}
`
/* 標題下方的裝飾：資料課的長條與折線，貼著畫面底邊，不會碰到字 */
const extras = {
  charts: () => {
    const v = [34, 52, 45, 70, 62, 88, 112], x = (i) => 6 + i * 74
    return `<svg class="extra" viewBox="0 0 512 150" width="512" height="150">${v.map((h, i) => `<rect x="${x(i)}" y="${150 - h}" width="50" height="${h + 12}" rx="9" fill="var(--hi)" opacity="${i === 6 ? 1 : 0.28}"/>`).join('')}
<polyline points="${v.map((h, i) => `${x(i) + 25},${132 - h * 1.02}`).join(' ')}" fill="none" stroke="#F2673A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>${v.map((h, i) => `<circle cx="${x(i) + 25}" cy="${132 - h * 1.02}" r="7.5" fill="#fff" stroke="#F2673A" stroke-width="5"/>`).join('')}</svg>`
  }
}
const html = (id, c) => {
  const lines = c.title.map((t) => `<span class="${/\[/.test(t) ? 'hi' : ''}">${t.replace(/[[\]]/g, '')}</span>`).join('')
  return `<!doctype html><meta charset="utf-8">${['500', '700', '900'].map((w) => font('noto-sans-tc', w)).join('')}${font('noto-serif-tc', 900)}${font('montserrat', 900)}${font('montserrat', 700)}<style>${css}</style>
<div class="cover ${c.style || ''} ${c.side || ''} ${c.ink === '#fff' ? 'dark' : ''}" style="--ink:${c.ink};--hi:${c.hi};--on:${c.on || 'transparent'};--dir:${c.side === 'right' ? '270deg' : '90deg'}">
<img class="photo" src="data:image/webp;base64,${readFileSync(photo(id)).toString('base64')}"><div class="scrim"></div>
${c.extra ? extras[c.extra]() : ''}<div class="text">${c.logos ? `<div class="logos">${c.logos.map(logo).join('')}</div>` : ''}<h1>${lines}</h1><p class="sub">${c.sub}</p></div></div>`
}

/** 在頁面裡執行：找出牆面顏色與主體位置，決定照片要不要往外移、標題可以多寬、底色要多濃 */
async function layout({ side, shift, width, size, veil, bottom, tint }) {
  await document.fonts.ready
  const cover = document.querySelector('.cover'), img = document.querySelector('.photo'); await img.decode()
  const W = 208, H = 130, right = side === 'right', k = document.createElement('canvas'); k.width = W; k.height = H
  const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H)
  const d = g.getImageData(0, 0, W, H).data, at = (x, y) => { const i = (y * W + (right ? W - 1 - x : x)) * 4; return [d[i], d[i + 1], d[i + 2]] }   // x 從有字的那一側往內數
  const median = (v) => v.sort((a, b) => a - b)[v.length >> 1], mid = (list) => [0, 1, 2].map((n) => median(list.map((p) => p[n])))
  const wall = mid(Array.from({ length: 68 * 96 }, (_, i) => at(6 + (i % 68), 10 + ((i / 68) | 0))))
  /* 每一列各自的牆色（光線上下不同），再看哪些格子不是牆 */
  const rows = Array.from({ length: H }, (_, y) => mid(Array.from({ length: 50 }, (_, x) => at(2 + x, y))))
  const busy = (x, y) => { const p = at(x, y), q = rows[y]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 72 }
  let mess = 0; for (let y = 24; y < 108; y++) for (let x = 10; x < 88; x++) mess += busy(x, y); mess /= 84 * 78
  /* 主體的位置：不是牆的格子的重心，只看沒有字的那一側 */
  let sx = 0, sy = 0, n = 0; for (let y = 6; y < H - 6; y++) for (let x = 84; x < W; x++) if (busy(x, y)) { sx += x; sy += y; n++ }
  const cx = n ? sx / n / W : 0.7, cy = n ? sy / n / H : 0.5
  /* 主體從哪裡開始：在這一行字的高度，從主體中心往有字的那一側走，走到連續幾格都是牆為止。
     有字那一側的桌面或筆電會被底色蓋淡，字壓在上面沒關係 */
  const edgeOf = (top, bottom) => {
    const y0 = Math.max(0, Math.floor(top / 5)), y1 = Math.min(H, Math.ceil(bottom / 5))
    const col = Array.from({ length: W }, (_, x) => { let k = 0; for (let y = y0; y < y1; y++) k += busy(x, y); return k / (y1 - y0) })
    const limit = Math.min(0.6, median(col.slice(4, 44)) + 0.25)
    let x = Math.round(cx * W), gap = 0
    while (x > 40 && gap < 5) { gap = col[x] > limit ? 0 : gap + 1; x-- }
    return x + gap < 62 ? 520 : (x + gap) * 5
  }
  /* 桌面的顏色和字太接近時，字只放在牆上 */
  const lum = (c) => { const [a, b, e] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * a + 0.7152 * b + 0.0722 * e }
  const rgb = (css_) => { const m = document.createElement('canvas').getContext('2d'); m.fillStyle = css_; m.fillRect(0, 0, 1, 1); return [...m.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(1) }
  if (side === 'top') {
    const s = getComputedStyle(cover), hex = '#' + wall.map((v) => v.toString(16).padStart(2, '0')).join(''); document.querySelector('h1').style.fontSize = (size ?? 100) + 'px'
    return { wall: hex, cx: 0.5, cy: 0.62, hit: 0, under: 0, move: 0, max: 0, floor: 0, k: 0, ink: contrast(rgb(s.color), wall), hi: contrast(rgb(s.getPropertyValue('--hi')), wall) }
  }
  const inkColor = rgb(getComputedStyle(cover).color), far0 = (p) => Math.abs(p[0] - wall[0]) + Math.abs(p[1] - wall[1]) + Math.abs(p[2] - wall[2])
  let desk = H; while (desk > 60 && far0(rows[desk - 1]) > 80) desk--
  const floor = bottom ?? (desk < H && contrast(inkColor, mid(rows.slice(desk))) < 4 ? 650 - desk * 5 : 0)
  /* 字級：每一行撐到差不多寬，兩行最大 132px、三行最大 102px */
  const text = document.querySelector('.text'), h = document.querySelector('h1'), spans = [...h.children], sub = document.querySelector('.sub'), head = document.querySelector('.logos') ? 96 : 0
  const most = size ?? Math.min(spans.length > 2 ? 102 : 132, (650 - floor - (floor ? 88 : 48) - head - 74) / 1.14 / spans.length)
  text.style.bottom = floor ? floor + 'px' : ''
  h.style.fontSize = '100px'
  const w = spans.map((s) => s.getBoundingClientRect().width), r = document.createRange(); r.selectNodeContents(sub); const sw = r.getBoundingClientRect().width
  const fit = (max) => {
    text.style.width = max + 'px'
    const size = Math.min(most, ...w.map((x) => (max / x) * 100))
    spans.forEach((s, i) => { s.style.fontSize = Math.min(most, Math.max(size, Math.min(size * 1.28, (max / w[i]) * 100))) + 'px' })
    sub.style.fontSize = Math.min(36, (36 * max) / sw) + 'px'
    return [...spans, sub].map((el) => { const q = document.createRange(); q.selectNodeContents(el); const b = (el === sub ? q : el).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, far: right ? 1040 - b.left : b.right, edge: edgeOf(b.top, b.bottom) } })
  }
  /* 標題越大越好，照片盡量不移；字碰到主體的話，寧可移一點或縮一點 */
  let best = null
  for (let max = width ?? 560; max >= (width ?? 390); max -= 17) {
    const lines = fit(max)
    for (const move of shift != null ? [shift] : [0, 25, 50, 75, 100, 125]) {
      const hit = Math.max(0, ...lines.map((l) => l.far + 18 - l.edge - move)), score = max - move * 0.55 - hit * 4
      if (!best || score > best.score) best = { score, max, move, hit }
    }
  }
  const { max, move, hit } = best, lines = fit(max), far = Math.max(...lines.map((l) => l.far))
  /* 每一行字的底下有多少不是牆的東西，例如伸出來的手 */
  const under = Math.max(...lines.map((l) => { let n = 0, all = 0; for (let y = Math.round(l.top / 5); y < Math.min(H, l.bottom / 5); y++) for (let x = Math.max(0, Math.round((56 - move) / 5)); x < (l.far - move) / 5; x++) { n += busy(x, y); all++ } return n / Math.max(1, all) }))
  const shade = tint ? rgb(tint) : wall, strength = veil ?? (tint ? 0.8 : mess < 0.03 ? 0.25 : mess < 0.12 ? 0.6 : 0.9), behind = wall.map((v, i) => v + (shade[i] - v) * strength * 0.86)
  /* 底色到主體的臉之前就要退乾淨，人才不會灰灰的 */
  const none = Math.max(far + 24, Math.min(far + 170, edgeOf(60, 330) + move + 30)), full = Math.min(far * 0.8, none - 150)
  for (const [name, value] of [['--wall', shade.join(' ')], ['--k', strength], ['--full', full + 'px'], ['--none', none + 'px']]) cover.style.setProperty(name, value)
  if (move) {   // 照片往外移，空出來的邊把外側 400px 的牆面慢慢拉寬來補：越靠邊拉得越多，牆和桌緣的線條才順
    const c = document.createElement('canvas'), q = c.getContext('2d'), long = 400 + move, b = move / long ** 2, a = 1 - 2 * move / long; c.width = 1040; c.height = 650; c.className = 'photo'
    if (right) q.translate(1040, 0), q.scale(-1, 1)
    const flip = document.createElement('canvas'), f = flip.getContext('2d'); flip.width = 1040; flip.height = 650
    if (right) f.translate(1040, 0), f.scale(-1, 1)
    f.drawImage(img, 0, 0, 1040, 650); q.imageSmoothingQuality = 'high'
    q.drawImage(flip, 400, 0, 640 - move, 650, long, 0, 640 - move, 650)
    for (let x = 0; x < long; x++) { const from = a * x + b * x * x, to = a * (x + 1) + b * (x + 1) ** 2; q.drawImage(flip, from, 0, Math.max(to - from, 0.5), 650, x, 0, 1, 650) }
    img.replaceWith(c)
  }
  const s = getComputedStyle(cover), ink = rgb(s.color), hi = rgb(s.getPropertyValue('--hi')), on = s.getPropertyValue('--on').trim()
  return { wall: '#' + wall.map((v) => v.toString(16).padStart(2, '0')).join(''), cx: right ? 1 - cx : cx, cy, hit: Math.round(hit), under: Math.round(under * 100), move, max, floor, k: strength, ink: contrast(ink, behind), hi: contrast(hi, on === 'transparent' ? behind : rgb(on)) }
}

/** 縮成各種尺寸的 WebP */
const encode = (page, src, jobs) => page.evaluate(async ({ src, jobs }) => {
  const img = new Image(); img.src = src; await img.decode()
  return jobs.map(({ w, h, q, crop }) => {
    const k = document.createElement('canvas'); k.width = w; k.height = h
    const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, ...(crop || [0, 0, img.naturalWidth, img.naturalHeight]), 0, 0, w, h)
    return k.toDataURL('image/webp', q).split(',')[1]
  })
}, { src, jobs })

mkdirSync(out, { recursive: true }); mkdirSync(temp, { recursive: true })
const browser = await chromium.launch(), meta = {}
const todo = (ids.length ? ids : Object.keys(covers).map(Number)).filter((id) => existsSync(photo(id)))
const work = async () => {
  const page = await browser.newPage({ viewport: { width: 1040, height: 650 } }), tool = await browser.newPage()
  for (let id; (id = todo.shift());) {
    const c = covers[id], file = join(temp, `${id}.html`), save = (name, data) => writeFileSync(join(out, name), Buffer.from(data, 'base64'))
    writeFileSync(file, html(id, c)); await page.goto(pathToFileURL(file).href)
    const m = await page.evaluate(layout, { side: c.side, shift: c.shift, width: c.width, size: c.size, veil: c.veil, bottom: c.bottom, tint: c.tint })
    const [large, small] = await encode(tool, 'data:image/png;base64,' + (await page.screenshot()).toString('base64'), [{ w: 1040, h: 650, q: 0.84 }, { w: 600, h: 375, q: 0.84 }])
    save(`${id}-l.webp`, large); save(`${id}.webp`, small)
    const spot = c.focus || focus[id], [x, y, w] = spot || [m.cx, m.cy, 0.6], cw = 1040 * w, ch = 650 * w
    const crop = [Math.max(0, Math.min(1040 - cw, x * 1040 - cw / 2)), Math.max(0, Math.min(650 - ch, y * 650 - ch / 2)), cw, ch]
    const [thumb] = await encode(tool, `data:image/webp;base64,${readFileSync(photo(id)).toString('base64')}`, [{ w: 240, h: 150, q: 0.84, crop }]); save(`${id}-s.webp`, thumb)
    meta[id] = [m.wall, Math.round((spot?.[0] ?? m.cx) * 100)]
    console.log(String(id).padStart(2), `外移 ${Math.round(m.move)}`, `字寬 ${Math.round(m.max)}`, `底色 ${m.k}`, m.floor ? `桌面 ${m.floor}` : '', `對比 ${m.ink} / ${m.hi}`, Math.min(m.ink, m.hi) < 3.5 ? '← 對比不足' : '', m.hit > 6 ? `← 字碰到主體 ${m.hit}px` : '', m.k < 0.5 && m.under > 3 ? `← 字底下有東西 ${m.under}%` : '')
  }
}
await Promise.all([work(), work(), work()])
await browser.close(); rmSync(temp, { recursive: true })

const file = process.env.OUT ? join(out, 'coverMeta.js') : join(root, 'src/data/coverMeta.js')
const old = existsSync(file) ? (await import(pathToFileURL(file).href)).coverMeta : {}, all = { ...old, ...meta }
writeFileSync(file, `/** 由 tools/covers/build.mjs 產生：課程 id → [照片的主色, 主體的橫向位置 %] */\nexport const coverMeta = {\n${Object.keys(all).map((id) => `  ${id}: ['${all[id][0]}', ${all[id][1]}]`).join(',\n')}\n}\n`)
