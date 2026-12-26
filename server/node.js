/**
 * 用一般的 Node 主機執行整個網站：npm run build 之後 npm start。
 * 要有 DATABASE_URL；填 local 就用這台電腦的 .data/，和開發時相同。
 */
import { readFile } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'

const { env } = process
const api = env.DATABASE_URL === 'local' ? await (await import('./dev.js')).openDev(env) : (await import('./index.js')).createServer(env)

/* 安全標頭和 Vercel 用同一份設定 */
const { headers } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
const everywhere = headers.find((h) => h.source === '/(.*)').headers

const app = new Hono()
app.use(async (c, next) => {
  await next()
  for (const { key, value } of everywhere) c.header(key, value)
})
app.route('/', api)
app.use(serveStatic({ root: './dist' }))

const port = Number(env.PORT) || 3000
serve({ fetch: app.fetch, port }, () => console.log(`學易點：http://localhost:${port}`))
