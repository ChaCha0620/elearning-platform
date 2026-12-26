/** 登入狀態：瀏覽器拿到一組隨機代碼（JavaScript 讀不到的 Cookie），資料庫只存它的雜湊值 */
import { randomBytes } from 'node:crypto'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { Problem, sha256 } from '../http.js'

const DAYS = 30
const isSecure = (c) => new URL(c.req.url).protocol === 'https:' || c.req.header('x-forwarded-proto') === 'https'
/* __Host- 開頭的 Cookie 只能由這個網域用 https 設定，子網域蓋不掉；本機開發沒有 https，用一般的名稱 */
const cookieName = (c) => (isSecure(c) ? '__Host-xyd' : 'xyd')
const cookieOptions = (c) => ({ path: '/', httpOnly: true, sameSite: 'Lax', secure: isSecure(c) })
const remember = (c, token) => setCookie(c, cookieName(c), token, { ...cookieOptions(c), maxAge: DAYS * 86400 })

export async function startSession(c, query, userId) {
  /* 同一個瀏覽器重新登入時，舊的那一次就不算了，才不會被當成另外一台裝置 */
  const old = getCookie(c, cookieName(c))
  if (old) await query('delete from sessions where token_hash = $1', [sha256(old)])
  const token = randomBytes(32).toString('base64url')
  await query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [sha256(token), userId, DAYS])
  remember(c, token)
}

export async function endSession(c, query) {
  const token = getCookie(c, cookieName(c))
  if (token) await query('delete from sessions where token_hash = $1', [sha256(token)])
  forget(c)
}

export const forget = (c) => deleteCookie(c, cookieName(c), cookieOptions(c))

/** 傳給前端的帳號資料 */
export const accountView = (row) => ({ id: row.id, email: row.email, name: row.name, createdAt: row.created_at })

/** 登出其他裝置；回傳登出了幾個 */
export async function endOtherSessions(c, query, userId) {
  const keep = sha256(getCookie(c, cookieName(c)) || '')
  return (await query('delete from sessions where user_id = $1 and token_hash <> $2 returning 1 as one', [userId, keep])).length
}

export async function countOtherSessions(c, query, userId) {
  const keep = sha256(getCookie(c, cookieName(c)) || '')
  const [row] = await query('select count(*)::int as others from sessions where user_id = $1 and token_hash <> $2 and expires_at > now()', [userId, keep])
  return row.others
}

/** 目前登入的人，沒有登入是 null。每天第一次使用時延長期限，常來的人不會被登出 */
export async function currentUser(c, query) {
  const token = getCookie(c, cookieName(c))
  if (!token) return null
  const hash = sha256(token)
  const [row] = await query(
    `select u.id, u.email, u.name, u.role, u.created_at, s.seen_at < now() - interval '1 day' as stale
     from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [hash])
  if (!row) return null
  if (row.stale) {
    await query('update sessions set seen_at = now(), expires_at = now() + make_interval(days => $2) where token_hash = $1', [hash, DAYS])
    remember(c, token)
  }
  return row
}

/** 需要登入的路由用；帳號放進 c.get('user') */
export const requireUser = (db) => async (c, next) => {
  const user = await currentUser(c, db.query)
  if (!user) throw new Problem(401, 'signed_out', '登入已經過期，請重新登入')
  c.set('user', user)
  await next()
}
