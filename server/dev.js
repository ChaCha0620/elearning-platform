/**
 * 開發用：npm run dev 時，把後端掛在同一個網址的 /api 底下，資料庫放在 .data/。
 * 不用註冊任何服務，也不會寄信；重設密碼的連結會印在終端機。
 */
import { mkdir } from 'node:fs/promises'
import { getRequestListener } from '@hono/node-server'

export const DEV_FEATURES = (env) => ({ accounts: true, mail: true, ai: Boolean(env.ANTHROPIC_API_KEY) })

export async function openDev(env) {
  const [{ createApp }, { createWriter }, { readConfig }, { openLocal }, { consoleMailer }] = await Promise.all([
    import('./app.js'), import('./ai/claude.js'), import('./config.js'), import('./db/local.js'), import('./mail.js')
  ])
  /* 資料庫的網址只用來打開功能，開發時連的是本機的資料夾 */
  const config = readConfig({ ...env, DATABASE_URL: 'local' })
  const dir = env.LOCAL_DATABASE || '.data/db'
  await mkdir(dir, { recursive: true })
  return createApp({
    config: { ...config, features: DEV_FEATURES(env) },
    db: await openLocal(dir), mail: consoleMailer(), ai: config.ai ? createWriter(config.ai) : null
  })
}

/* Vite 改設定後會重新啟動，但同一個資料夾不能打開兩次 */
const devApp = (env) => (globalThis.__xydDevApp ??= openDev(env))

export function devServer(env) {
  return {
    name: 'xueyidian-api',
    apply: 'serve',
    configureServer(vite) {
      const listener = devApp(env).then((app) => getRequestListener(app.fetch))
      listener.catch((error) => vite.config.logger.error(`後端啟動失敗：${error.message}`))
      vite.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) return next()
        try {
          return (await listener)(req, res)
        } catch (error) {
          return next(error)
        }
      })
    }
  }
}
