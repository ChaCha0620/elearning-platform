import { createHash } from 'node:crypto'

/** 可以直接顯示給使用者看的錯誤；code 讓前端判斷要怎麼處理 */
export class Problem extends Error {
  constructor(status, code, message, extra = {}) {
    super(message)
    Object.assign(this, { status, code, extra })
  }
}

/* NUL 與被切斷的表情符號，Postgres 的 jsonb 都不收 */
const clean = (_, value) => (typeof value === 'string' ? value.replaceAll('\0', '').toWellFormed() : value)

/** 讀出請求內容並檢查格式；格式不對時，回傳第一個說得出原因的錯誤 */
export async function read(c, schema) {
  let body
  try {
    body = JSON.parse(await c.req.text(), clean)
  } catch {
    throw new Problem(400, 'bad_request', '送出的內容格式不正確')
  }
  const parsed = schema.safeParse(body)
  if (parsed.success) return parsed.data
  const [issue] = parsed.error.issues
  throw new Problem(400, 'bad_request', /[\u4e00-\u9fff]/.test(issue.message) ? issue.message : '送出的內容格式不正確', { field: String(issue.path[0] ?? '') })
}

/**
 * 會改動資料的請求，只收自己網站送來的 JSON。
 * 登入用的 Cookie 會自動附上，少了這一關，別的網站就能替使用者送出請求。
 */
export function sameOriginOnly() {
  return async (c, next) => {
    if (c.req.method === 'GET' || c.req.method === 'HEAD') return next()
    const origin = c.req.header('origin')
    const site = c.req.header('sec-fetch-site')
    const from = origin && URL.parse(origin)?.host
    const own = origin ? Boolean(from) && [c.req.header('host'), new URL(c.req.url).host].includes(from) : !site || site === 'same-origin'
    if (!own || !c.req.header('content-type')?.startsWith('application/json')) throw new Problem(403, 'forbidden', '這個請求不是從學易點送出的')
    return next()
  }
}

/* 同一戶的 IPv6 位址會一直換，只看前半段才限制得住 */
export function networkOf(ip) {
  const v4 = ip.match(/^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i)
  if (v4 || !ip.includes(':')) return v4?.[1] ?? ip
  const [left, right] = ip.split('::').map((part) => part.split(':').filter(Boolean))
  const full = right ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left
  return full.slice(0, 4).join(':')
}

/** 請求來自哪裡，用來計算次數；直接連線時看連線本身，只有 Vercel 給的標頭才相信 */
export function clientIp(c, trustProxy) {
  const forwarded = trustProxy && (c.req.header('x-real-ip') || c.req.header('x-forwarded-for')?.split(',')[0])
  return networkOf((forwarded || c.env?.incoming?.socket?.remoteAddress || 'unknown').trim())
}

export const sha256 = (text) => createHash('sha256').update(text).digest('hex')
