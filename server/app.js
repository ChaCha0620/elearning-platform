import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { aiRoutes, clearOldTexts } from './ai/routes.js'
import { authRoutes, clearExpired } from './auth/routes.js'
import { background } from './background.js'
import { clearDeleted, communityRoutes } from './community.js'
import { migrate } from './db/migrate.js'
import { Problem, sameOriginOnly } from './http.js'
import { syncRoutes } from './sync.js'

/* 過期的資料：每次啟動清一次，之後每小時清一次 */
const CLEAN_EVERY = 3_600_000
const clean = (query) => Promise.all([clearExpired(query), clearDeleted(query), clearOldTexts(query)])

/**
 * 整個後端。資料庫、寄信與 AI 都從外面給，正式環境、開發與測試才能換成不同的做法：
 *   db    { query, tx }        見 db/postgres.js 與 db/local.js
 *   mail  { sendReset }        沒有設定寄信時是 null
 *   ai    { write }            沒有設定 AI 時是 null
 */
export function createApp({ config, db, mail = null, ai = null }) {
  const app = new Hono().basePath('/api')

  /* 第一個請求進來時把資料表準備好；失敗的話下一個請求再試 */
  let ready = null
  const prepare = () => (ready ??= migrate(db).catch((error) => { ready = null; throw error }))

  app.onError((error, c) => {
    if (error instanceof Problem) return c.json({ error: { code: error.code, message: error.message, ...error.extra } }, error.status)
    console.error(`${c.req.method} ${c.req.path}`, error)
    return c.json({ error: { code: 'server', message: '伺服器出了點問題，請稍後再試' } }, 500)
  })
  app.notFound((c) => c.json({ error: { code: 'not_found', message: '沒有這個功能' } }, 404))

  app.use(async (c, next) => {
    await next()
    c.header('Cache-Control', 'no-store') // 回答都和登入的人有關，不能被中途的快取留下來
  })

  /** 部署後打開 /api/health，就知道哪些功能設定好了 */
  app.get('/health', async (c) => {
    if (db) await prepare()
    return c.json({ database: Boolean(db), ...config.features }, db ? 200 : 503)
  })

  /* 專案先部署、資料庫後來才接上的時候，說清楚少了什麼 */
  if (!db) {
    app.use(() => { throw new Problem(503, 'no_database', '後端還沒有設定資料庫') })
    return app
  }

  let cleaned = 0
  app.use(async (c, next) => {
    await prepare()
    if (Date.now() - cleaned > CLEAN_EVERY) {
      cleaned = Date.now()
      background(c, clean(db.query))
    }
    await next()
  })
  app.use(sameOriginOnly())

  const small = bodyLimit({ maxSize: 64_000, onError: () => { throw new Problem(413, 'too_large', '送出的內容太長') } })
  app.use('/auth/*', small)
  app.route('/auth', authRoutes({ db, mail, config }))
  app.route('/sync', syncRoutes({ db }))
  app.use('/community/*', small)
  app.route('/community', communityRoutes({ db }))
  app.use('/ai/*', small)
  app.route('/ai', aiRoutes({ db, ai, config }))

  return app
}
