import { randomBytes, randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { z } from 'zod'
import { emailProblem, nameProblem, normalizeEmail, PASSWORD_MAX, passwordProblem } from '../../src/utils/accountRules.js'
import { background } from '../background.js'
import { clientIp, Problem, read, sha256 } from '../http.js'
import { DAY, enforce, forgive, hit, HOUR, MINUTE } from '../limits.js'
import { hashPassword, isOutdated, verifyPassword } from './password.js'
import { accountView, countOtherSessions, currentUser, endOtherSessions, endSession, forget, requireUser, startSession } from './sessions.js'

const RESET_MINUTES = 60
/* 全站一天最多寄幾封：寄信的信箱才不會因為被濫用而停權 */
const MAILS_A_DAY = 100

/* 用 accountRules 的說法回報錯誤 */
const ruled = (schema, problem) => schema.superRefine((value, ctx) => {
  const message = problem(value)
  if (message) ctx.addIssue({ code: 'custom', message })
})
const email = ruled(z.string().max(400), emailProblem).transform(normalizeEmail)
const name = ruled(z.string().max(200), nameProblem).transform((value) => value.trim())
const typed = z.string().max(PASSWORD_MAX) // 使用者輸入的現有密碼：對不對由雜湊決定
const fresh = z.string().max(1000)

const registerBody = z.object({ name, email, password: fresh })
const loginBody = z.object({ email: z.string().max(400).transform(normalizeEmail), password: typed.catch('') })

const checkPassword = (password, mail) => {
  const message = passwordProblem(password, mail)
  if (message) throw new Problem(400, 'bad_request', message, { field: 'password' })
}

export function authRoutes({ db, mail, config }) {
  const app = new Hono()
  const { query } = db
  const member = requireUser(db)
  const ipOf = (c) => clientIp(c, config.trustProxy)
  const loginPair = (c, address) => `${ipOf(c)} ${address}`

  app.post('/register', async (c) => {
    const body = await read(c, registerBody)
    checkPassword(body.password, body.email)
    await enforce(query, 'register', ipOf(c), 10, HOUR, '這個網路註冊太多次了')
    const password = await hashPassword(body.password)
    const [user] = await query(
      `insert into users (id, email, name, password) values ($1, $2, $3, $4)
       on conflict (email) do nothing returning id, email, name, created_at`, [randomUUID(), body.email, body.name, password])
    if (!user) throw new Problem(409, 'email_taken', '這個 Email 註冊過了，請改用登入', { field: 'email' })
    await startSession(c, query, user.id)
    return c.json({ user: accountView(user) }, 201)
  })

  app.post('/login', async (c) => {
    const body = await read(c, loginBody)
    const ip = ipOf(c)
    const pair = loginPair(c, body.email)
    await enforce(query, 'login-ip', ip, 60, 15 * MINUTE)
    await enforce(query, 'login', pair, 8, 15 * MINUTE)
    /* 換很多個 IP 來猜同一個帳號時，也有上限 */
    await enforce(query, 'login-email', body.email, 300, HOUR)
    const [user] = await query('select id, email, name, password, created_at from users where email = $1', [body.email])
    if (!(await verifyPassword(body.password, user?.password))) throw new Problem(401, 'bad_login', 'Email 或密碼不正確', { field: 'password' })
    await forgive(query, 'login', pair)
    if (isOutdated(user.password)) await query('update users set password = $2 where id = $1', [user.id, await hashPassword(body.password)])
    await startSession(c, query, user.id)
    return c.json({ user: accountView(user) })
  })

  app.post('/logout', async (c) => {
    await endSession(c, query)
    return c.json({ ok: true })
  })

  /* 沒有登入也回 200：這只是問一下目前是誰，不是錯誤 */
  app.get('/me', async (c) => {
    const user = await currentUser(c, query)
    if (!user) forget(c)
    return c.json({ user: user && accountView(user) })
  })

  app.patch('/me', member, async (c) => {
    const body = await read(c, z.object({ name }))
    const [user] = await query('update users set name = $2 where id = $1 returning id, email, name, created_at', [c.get('user').id, body.name])
    return c.json({ user: accountView(user) })
  })

  const confirm = async (c, password, wrong) => {
    const { id } = c.get('user')
    await enforce(query, 'confirm', id, 10, 15 * MINUTE)
    const [row] = await query('select password from users where id = $1', [id])
    if (!(await verifyPassword(password, row?.password))) throw new Problem(403, 'bad_password', wrong, { field: 'current' })
    await forgive(query, 'confirm', id)
  }

  /** 換密碼後，其他裝置要用新密碼重新登入 */
  app.post('/password', member, async (c) => {
    const body = await read(c, z.object({ current: typed.catch(''), next: fresh }))
    const user = c.get('user')
    const message = passwordProblem(body.next, user.email)
    if (message) throw new Problem(400, 'bad_request', message, { field: 'next' })
    await confirm(c, body.current, '目前的密碼不正確')
    await query('update users set password = $2 where id = $1', [user.id, await hashPassword(body.next)])
    return c.json({ signedOut: await endOtherSessions(c, query, user.id) })
  })

  app.get('/sessions', member, async (c) => c.json({ others: await countOtherSessions(c, query, c.get('user').id) }))
  app.post('/sessions/end', member, async (c) => c.json({ signedOut: await endOtherSessions(c, query, c.get('user').id) }))

  /** 刪除帳號：紀錄、提問與評價跟著一起刪除（schema.js 的 on delete cascade） */
  app.post('/delete', member, async (c) => {
    const body = await read(c, z.object({ password: typed.catch('') }))
    await confirm(c, body.password, '密碼不正確')
    await query('delete from users where id = $1', [c.get('user').id])
    forget(c)
    return c.json({ ok: true })
  })

  /* 不管有沒有這個帳號，回答與花的時間都一樣；信在回答之後才寄 */
  app.post('/forgot', async (c) => {
    if (!mail) throw new Problem(404, 'no_mail', '這個網站還沒有開啟寄信功能')
    const body = await read(c, z.object({ email }))
    const ip = ipOf(c)
    await enforce(query, 'forgot-ip', ip, 10, HOUR)
    background(c, (async () => {
      const [user] = await query('select id, email from users where email = $1', [body.email])
      if (!user || !(await hit(query, 'forgot', user.id, 3, HOUR)).ok) return
      if (!(await hit(query, 'mail', 'all', MAILS_A_DAY, DAY)).ok) return console.warn(`今天已經寄出 ${MAILS_A_DAY} 封信，先不再寄`)
      const token = randomBytes(32).toString('base64url')
      await query('insert into password_resets (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(mins => $3))', [sha256(token), user.id, RESET_MINUTES])
      await mail.sendReset({ to: user.email, link: `${config.siteUrl || new URL(c.req.url).origin}/#/reset?token=${token}`, minutes: RESET_MINUTES })
    })())
    return c.json({ ok: true })
  })

  app.post('/reset', async (c) => {
    const body = await read(c, z.object({ token: z.string().min(1).max(200), password: fresh }))
    await enforce(query, 'reset', ipOf(c), 20, HOUR)
    checkPassword(body.password)
    const password = await hashPassword(body.password)
    const user = await db.tx(async (run) => {
      const [found] = await run('delete from password_resets where token_hash = $1 and expires_at > now() returning user_id', [sha256(body.token)])
      if (!found) return null
      await run('delete from password_resets where user_id = $1', [found.user_id])
      await run('delete from sessions where user_id = $1', [found.user_id])
      const [row] = await run('update users set password = $2 where id = $1 returning email', [found.user_id, password])
      return row
    })
    if (!user) throw new Problem(400, 'bad_token', '這個連結已經失效，請重新申請一次')
    await forgive(query, 'login', loginPair(c, user.email)) // 忘記密碼的人多半已經猜錯好幾次，換好就要能登入
    return c.json({ email: user.email })
  })

  return app
}

/** 過期的登入、重設連結與次數紀錄不用留著 */
export async function clearExpired(query) {
  await query('delete from sessions where expires_at < now()')
  await query('delete from password_resets where expires_at < now()')
  await query(`delete from limits where resets_at < now() - make_interval(secs => $1)`, [DAY])
}
