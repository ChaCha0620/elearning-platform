import { createApp } from '../../server/app.js'
import { COST } from '../../server/auth/password.js'
import { openLocal } from '../../server/db/local.js'

/* 正式環境的密碼雜湊故意很慢；測試時調低，流程一樣 */
export const realCost = { ...COST }
Object.assign(COST, { N: 1024, p: 1 })

/** 一個跑在記憶體裡的後端；mails 收集寄出去的信，later 是還沒做完的背景工作 */
export async function startApp({ ai = null, mail = true, aiLimit = 200 } = {}) {
  const db = await openLocal()
  const mails = []
  const later = []
  const app = createApp({
    db, ai,
    mail: mail ? { sendReset: async (info) => { mails.push(info) } } : null,
    config: { features: { accounts: true, mail, ai: Boolean(ai) }, siteUrl: 'https://xyd.test', trustProxy: false, ai: ai && { dailyLimit: aiLimit } }
  })
  return { app, db, mails, settle: () => Promise.all(later.splice(0)), device: (ip = '10.0.0.1') => createDevice(app, ip, later) }
}

/** 模擬一個瀏覽器：記得 Cookie，送出的請求和網站同一個來源 */
export function createDevice(app, ip, later = []) {
  const jar = new Map()
  const call = async (method, path, body, headers = {}) => {
    const response = await app.request(`https://xyd.test/api${path}`, {
      method,
      headers: {
        ...(method !== 'GET' && { origin: 'https://xyd.test', 'content-type': 'application/json' }),
        cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...headers
      },
      body: body === undefined ? (method === 'GET' ? undefined : '{}') : typeof body === 'string' ? body : JSON.stringify(body)
    }, { incoming: { socket: { remoteAddress: ip } }, later: (task) => later.push(task) })
    for (const line of response.headers.getSetCookie()) {
      const [pair, ...options] = line.split('; ')
      const [name, value] = pair.split('=')
      if (options.some((o) => o.toLowerCase() === 'max-age=0')) jar.delete(name)
      else jar.set(name, value)
    }
    return { status: response.status, body: await response.json(), headers: response.headers }
  }
  return {
    jar, call,
    get: (path) => call('GET', path),
    post: (path, body) => call('POST', path, body),
    put: (path, body) => call('PUT', path, body),
    patch: (path, body) => call('PATCH', path, body),
    del: (path) => call('DELETE', path),
    register: (email = 'ling@example.com', name = '小林', password = 'correct horse') => call('POST', '/auth/register', { email, name, password })
  }
}

export const at = (minutes = 0) => new Date(Date.now() + minutes * 60_000).toISOString()
