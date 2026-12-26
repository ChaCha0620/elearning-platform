// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readConfig } from '../../server/config.js'
import { featuresOf } from '../../server/features.js'
import { createServer } from '../../server/index.js'

const DATABASE_URL = 'postgres://user:pass@db.example.com/xyd'
const mail = { SMTP_USER: 'me@example.com', SMTP_PASS: 'app-password' }

describe('依環境變數決定開哪些功能', () => {
  it('什麼都沒設定就是只用瀏覽器的版本；沒有資料庫時，其他設定也不會單獨生效', () => {
    const off = { accounts: false, mail: false, ai: false }
    expect(featuresOf({})).toEqual(off)
    expect(featuresOf({ ...mail, SITE_URL: 'https://example.com', ANTHROPIC_API_KEY: 'key' })).toEqual(off)
  })

  it('有資料庫就有帳號；寄信要知道網站的網址，AI 要有金鑰', () => {
    expect(featuresOf({ DATABASE_URL })).toEqual({ accounts: true, mail: false, ai: false })
    expect(featuresOf({ DATABASE_URL, ...mail })).toMatchObject({ mail: false })
    expect(featuresOf({ DATABASE_URL, ...mail, VERCEL: '1' })).toMatchObject({ mail: true })
    expect(featuresOf({ DATABASE_URL, ANTHROPIC_API_KEY: 'key' })).toMatchObject({ ai: true })
  })

  it('信裡的網址：正式版用正式網域，預覽版用自己的網址，自己填的優先', () => {
    const vercel = { VERCEL: '1', VERCEL_URL: 'xyd-git-dev.vercel.app', VERCEL_PROJECT_PRODUCTION_URL: 'xyd.vercel.app' }
    expect(readConfig({ ...vercel, VERCEL_ENV: 'production' }).siteUrl).toBe('https://xyd.vercel.app')
    expect(readConfig({ ...vercel, VERCEL_ENV: 'preview' }).siteUrl).toBe('https://xyd-git-dev.vercel.app')
    expect(readConfig({ ...vercel, SITE_URL: 'https://example.com/' }).siteUrl).toBe('https://example.com')
  })
})

it('先部署、還沒接資料庫時，後端不會當掉，會說少了什麼', async () => {
  const app = createServer({})
  const health = await app.request('/api/health')
  expect(health.status).toBe(503)
  expect(await health.json()).toEqual({ database: false, accounts: false, mail: false, ai: false })
  const login = await app.request('/api/auth/login', { method: 'POST', body: '{}' })
  expect(login.status).toBe(503)
  expect((await login.json()).error).toEqual({ code: 'no_database', message: '後端還沒有設定資料庫' })
})
