// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { COST, hashPassword, verifyPassword } from '../../server/auth/password.js'
import { networkOf } from '../../server/http.js'
import { realCost, startApp } from './helpers.js'

let server
beforeAll(async () => { server = await startApp() })
afterAll(() => server.db.close())
/* 每一段用不同的 IP，次數限制才不會互相影響 */
let net = 0
const device = (ip = `10.1.${++net}.1`) => server.device(ip)

describe('註冊', () => {
  it('建立帳號後就是登入狀態，Cookie 讀不到也偷不走', async () => {
    const phone = device()
    const { status, body, headers } = await phone.register('New.User@Example.com ', ' 小天 ')
    expect(status).toBe(201)
    expect(body.user).toMatchObject({ email: 'new.user@example.com', name: '小天' })
    expect(headers.get('set-cookie')).toMatch(/^__Host-xyd=[\w-]{43}; Max-Age=2592000; Path=\/; HttpOnly; Secure; SameSite=Lax$/)
    expect((await phone.get('/auth/me')).body.user.name).toBe('小天')
    expect(JSON.stringify(body)).not.toContain('scrypt')
  })

  it('同一個 Email 不能註冊兩次，大小寫算同一個', async () => {
    await device().register('twice@example.com')
    const { status, body } = await device().register('TWICE@example.com')
    expect(status).toBe(409)
    expect(body.error).toMatchObject({ code: 'email_taken', field: 'email' })
  })

  it.each([
    [{ name: '', email: 'a@b.cc', password: 'correct horse' }, 'name', '請輸入暱稱'],
    [{ name: '小天', email: 'abc', password: 'correct horse' }, 'email', 'Email 格式不正確'],
    [{ name: '小天', email: 'a@b.cc', password: '1234567' }, 'password', '密碼至少需要 8 個字元'],
    [{ name: '小天', email: 'a@b.cc', password: 'password123' }, 'password', '這個密碼太容易被猜到，請換一個'],
    [{ name: '小天', email: 'tiantian@b.cc', password: 'TianTian' }, 'password', '這個密碼太容易被猜到，請換一個'],
    [{ name: '小天', email: 'a@b.cc', password: '１２３４５６７８' }, 'password', '這個密碼太容易被猜到，請換一個']
  ])('擋下不合規則的資料 %o', async (form, field, message) => {
    const { status, body } = await device().post('/auth/register', form)
    expect(status).toBe(400)
    expect(body.error).toMatchObject({ field, message })
  })

  it('資料庫只存雜湊值', async () => {
    await device().register('hash@example.com', '小林', 'plain-text-secret')
    const [row] = await server.db.query(`select password from users where email = 'hash@example.com'`)
    expect(row.password).toMatch(/^scrypt\$\d+\$8\$1\$[\w-]{22}\$[\w-]{43}$/)
    const tokens = await server.db.query('select token_hash from sessions')
    expect(tokens.every((t) => /^[0-9a-f]{64}$/.test(t.token_hash))).toBe(true)
  })
})

describe('密碼', () => {
  it('全形與半形算同一個；錯的與不存在的都不通過', async () => {
    const stored = await hashPassword('Ａbc12345！')
    expect(await verifyPassword('Abc12345!', stored)).toBe(true)
    expect(await verifyPassword('abc12345!', stored)).toBe(false)
    expect(await verifyPassword('Abc12345!', undefined)).toBe(false)
  })

  it('強度調高之後，下次登入會自動換成新的雜湊', async () => {
    expect(realCost).toEqual({ N: 32768, r: 8, p: 3 })
    const me = device()
    await me.register('upgrade@example.com')
    COST.N = 2048
    const login = () => device().post('/auth/login', { email: 'upgrade@example.com', password: 'correct horse' })
    expect((await login()).status).toBe(200)
    const [row] = await server.db.query(`select password from users where email = 'upgrade@example.com'`)
    expect(row.password).toMatch(/^scrypt\$2048\$/)
    expect((await login()).status).toBe(200)
    COST.N = 1024
  })
})

describe('登入與登出', () => {
  it('換一台裝置也能登入，登出之後原本的代碼失效', async () => {
    const laptop = device()
    const phone = device()
    await laptop.register('two@example.com')
    expect((await phone.post('/auth/login', { email: ' Two@Example.com', password: 'correct horse' })).status).toBe(200)
    const stolen = new Map(phone.jar)
    await phone.post('/auth/logout')
    expect(phone.jar.size).toBe(0)
    stolen.forEach((v, k) => phone.jar.set(k, v))
    expect((await phone.get('/auth/me')).body.user).toBeNull()
    expect((await laptop.get('/auth/me')).body.user.email).toBe('two@example.com')
  })

  it('密碼錯和沒有這個帳號，說法一樣', async () => {
    await device().register('real@example.com')
    const wrong = await device().post('/auth/login', { email: 'real@example.com', password: 'wrong password' })
    const nobody = await device().post('/auth/login', { email: 'nobody@example.com', password: 'wrong password' })
    expect(wrong.status).toBe(401)
    expect(wrong.body).toEqual(nobody.body)
  })

  it('連續猜錯會被擋下來，別的裝置不受影響', async () => {
    await device().register('guess@example.com')
    const thief = device()
    for (let i = 0; i < 8; i++) expect((await thief.post('/auth/login', { email: 'guess@example.com', password: `guess ${i}` })).status).toBe(401)
    const blocked = await thief.post('/auth/login', { email: 'guess@example.com', password: 'correct horse' })
    expect(blocked.status).toBe(429)
    expect(blocked.body.error.message).toBe('嘗試次數太多，請 15 分鐘後再試')
    expect((await device().post('/auth/login', { email: 'guess@example.com', password: 'correct horse' })).status).toBe(200)
  })

  it('登入成功後，之前打錯的次數不再累計', async () => {
    const me = device()
    await me.register('typo@example.com')
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 5; i++) await me.post('/auth/login', { email: 'typo@example.com', password: 'oops oops' })
      expect((await me.post('/auth/login', { email: 'typo@example.com', password: 'correct horse' })).status).toBe(200)
    }
  })

  it('同一個瀏覽器再登入一次，不會算成另外一台裝置', async () => {
    const me = device()
    await me.register('again@example.com')
    const [old] = [...me.jar.values()]
    await me.post('/auth/login', { email: 'again@example.com', password: 'correct horse' })
    expect((await me.get('/auth/sessions')).body.others).toBe(0)
    expect([...me.jar.values()]).not.toContain(old)
    me.jar.set([...me.jar.keys()][0], old)
    expect((await me.get('/auth/me')).body.user).toBeNull()
  })

  it('30 天沒使用就要重新登入；常來的人自動延長', async () => {
    const me = device()
    await me.register('stay@example.com')
    const mine = `user_id = (select id from users where email = 'stay@example.com')`
    await server.db.query(`update sessions set seen_at = now() - interval '2 days', expires_at = now() + interval '1 day' where ${mine}`)
    const { headers } = await me.get('/auth/me')
    expect(headers.get('set-cookie')).toContain('Max-Age=2592000')
    const [row] = await server.db.query(`select expires_at > now() + interval '29 days' as extended from sessions where ${mine}`)
    expect(row.extended).toBe(true)
    await server.db.query(`update sessions set expires_at = now() - interval '1 second' where ${mine}`)
    expect((await me.get('/auth/me')).body.user).toBeNull()
    expect((await me.patch('/auth/me', { name: '小林' })).body.error.code).toBe('signed_out')
  })
})

describe('別的網站', () => {
  it('不能替使用者送出請求', async () => {
    const me = device()
    await me.register('csrf@example.com')
    const send = (headers, body = '{"name":"被改掉"}') => me.call('PATCH', '/auth/me', body, headers)
    expect((await send({ origin: 'https://evil.test' })).status).toBe(403)
    expect((await send({ origin: 'null' })).status).toBe(403)
    expect((await send({ 'content-type': 'text/plain' })).status).toBe(403)
    expect((await me.get('/auth/me')).body.user.name).toBe('小林')
    expect((await send({})).status).toBe(200)
  })
})

describe('帳號設定', () => {
  it('改暱稱', async () => {
    const me = device()
    await me.register('name@example.com')
    expect((await me.patch('/auth/me', { name: ' 阿凌 ' })).body.user.name).toBe('阿凌')
    expect((await me.patch('/auth/me', { name: ' ' })).body.error.message).toBe('請輸入暱稱')
    expect((await me.patch('/auth/me', { name: '一'.repeat(21) })).body.error.message).toBe('暱稱最多 20 個字')
  })

  it('換密碼要先輸入目前的；換完其他裝置會登出，這台不會', async () => {
    const laptop = device()
    const phone = device()
    await laptop.register('change@example.com')
    await phone.post('/auth/login', { email: 'change@example.com', password: 'correct horse' })
    expect((await laptop.get('/auth/sessions')).body.others).toBe(1)
    expect((await laptop.post('/auth/password', { current: 'nope nope', next: 'battery staple' })).body.error).toMatchObject({ code: 'bad_password', field: 'current' })
    expect((await laptop.post('/auth/password', { current: 'correct horse', next: '12345678' })).body.error).toMatchObject({ field: 'next' })
    expect((await laptop.post('/auth/password', { current: 'correct horse', next: 'battery staple' })).body).toEqual({ signedOut: 1 })
    expect((await phone.get('/auth/me')).body.user).toBeNull()
    expect((await laptop.get('/auth/me')).body.user.email).toBe('change@example.com')
    expect((await phone.post('/auth/login', { email: 'change@example.com', password: 'correct horse' })).status).toBe(401)
    expect((await phone.post('/auth/login', { email: 'change@example.com', password: 'battery staple' })).status).toBe(200)
  })

  it('可以只登出其他裝置', async () => {
    const laptop = device()
    const phone = device()
    await laptop.register('others@example.com')
    await phone.post('/auth/login', { email: 'others@example.com', password: 'correct horse' })
    expect((await laptop.post('/auth/sessions/end')).body.signedOut).toBe(1)
    expect((await phone.get('/auth/me')).body.user).toBeNull()
    expect((await laptop.get('/auth/me')).body.user).not.toBeNull()
  })

  it('刪除帳號要輸入密碼，刪掉之後什麼都不留', async () => {
    const me = device()
    const { body } = await me.register('bye@example.com')
    await me.post('/sync', { user: body.user.id, since: 0, changes: [{ key: 'notes.items', base: 0, at: new Date().toISOString(), data: [{ id: 'n1', text: '筆記' }] }] })
    expect((await me.post('/auth/delete', { password: 'wrong wrong' })).status).toBe(403)
    expect((await me.post('/auth/delete', { password: 'correct horse' })).status).toBe(200)
    expect(me.jar.size).toBe(0)
    for (const table of ['sessions', 'records', 'questions', 'replies', 'votes', 'reviews']) {
      expect(await server.db.query(`select 1 from ${table} where user_id = $1`, [body.user.id]), table).toEqual([])
    }
    expect((await me.register('bye@example.com')).status).toBe(201)
  })
})

describe('忘記密碼', () => {
  const tokenIn = (mail) => new URL(mail.link.replace('/#/', '/')).searchParams.get('token')

  it('信裡的連結能設定新密碼，只能用一次，用過之後所有裝置都要重新登入', async () => {
    const me = device()
    await me.register('forgot@example.com', '小<林>')
    expect((await me.post('/auth/forgot', { email: 'Forgot@example.com' })).body).toEqual({ ok: true })
    await server.settle()
    const mail = server.mails.at(-1)
    expect(mail).toMatchObject({ to: 'forgot@example.com', minutes: 60 })
    expect(JSON.stringify(mail)).not.toContain('小<林>') // 暱稱是別人填的，不能跟著寄出去
    expect(mail.link).toMatch(/^https:\/\/xyd\.test\/#\/reset\?token=/)
    const token = tokenIn(mail)
    expect((await me.post('/auth/reset', { token, password: '1234' })).body.error.field).toBe('password')
    expect((await me.post('/auth/reset', { token, password: 'brand new one' })).body).toEqual({ email: 'forgot@example.com' })
    expect((await me.get('/auth/me')).body.user).toBeNull()
    expect((await me.post('/auth/reset', { token, password: 'another one!' })).body.error.code).toBe('bad_token')
    expect((await me.post('/auth/login', { email: 'forgot@example.com', password: 'brand new one' })).status).toBe(200)
  })

  it('猜錯太多次被擋下來的人，換好密碼馬上就能登入', async () => {
    const me = device()
    await me.register('locked@example.com')
    await me.post('/auth/logout')
    for (let i = 0; i < 9; i++) await me.post('/auth/login', { email: 'locked@example.com', password: `guess ${i}` })
    expect((await me.post('/auth/login', { email: 'locked@example.com', password: 'correct horse' })).status).toBe(429)
    await me.post('/auth/forgot', { email: 'locked@example.com' })
    await server.settle()
    await me.post('/auth/reset', { token: tokenIn(server.mails.at(-1)), password: 'brand new one' })
    expect((await me.post('/auth/login', { email: 'locked@example.com', password: 'brand new one' })).status).toBe(200)
  })

  it('沒有這個帳號時回答一樣，但不會寄信', async () => {
    const before = server.mails.length
    expect((await device().post('/auth/forgot', { email: 'ghost@example.com' })).body).toEqual({ ok: true })
    await server.settle()
    expect(server.mails.length).toBe(before)
  })

  it('連結過期就不能用；同一個人一小時最多寄三封', async () => {
    const me = device()
    await me.register('expire@example.com')
    const before = server.mails.length
    for (let i = 0; i < 5; i++) {
      await me.post('/auth/forgot', { email: 'expire@example.com' })
      await server.settle()
    }
    expect(server.mails.length - before).toBe(3)
    await server.db.query('update password_resets set expires_at = now() - interval \'1 second\'')
    expect((await me.post('/auth/reset', { token: tokenIn(server.mails.at(-1)), password: 'brand new one' })).body.error.code).toBe('bad_token')
  })

  it('全站一天寄出的信有上限，寄信的信箱才不會被停權', async () => {
    const me = device()
    await me.register('many@example.com')
    await me.post('/auth/forgot', { email: 'many@example.com' })
    await server.settle()
    const before = server.mails.length
    await server.db.query(`update limits set hits = 100 where key like 'mail:%'`)
    expect((await me.post('/auth/forgot', { email: 'many@example.com' })).body).toEqual({ ok: true })
    await server.settle()
    expect(server.mails.length).toBe(before)
    await server.db.query(`delete from limits where key like 'mail:%'`)
  })
})

describe('其他', () => {
  it('不存在的路徑、壞掉的內容都有清楚的回答，而且不會被快取', async () => {
    const me = device()
    expect((await me.get('/nope')).status).toBe(404)
    const broken = await me.call('POST', '/auth/login', '{"email":')
    expect(broken.body.error.message).toBe('送出的內容格式不正確')
    expect(broken.headers.get('cache-control')).toBe('no-store')
    expect((await me.call('POST', '/auth/login', JSON.stringify({ email: 'a@b.cc', password: 'x'.repeat(70_000) }))).status).toBe(413)
    expect((await me.get('/health')).body).toEqual({ database: true, accounts: true, mail: true, ai: false })
  })

  it('過期的資料會在有人使用時順便清掉', async () => {
    const mine = await startApp()
    await mine.device().get('/health')
    await mine.db.query("insert into limits (key, hits, resets_at) values ('old', 1, now() - interval '2 days'), ('new', 1, now() + interval '1 hour')")
    await mine.device().get('/auth/me')
    await mine.settle()
    expect(await mine.db.query('select key from limits')).toEqual([{ key: 'new' }])
    await mine.db.close()
  })

  it('IPv6 只看前半段，同一戶換位址也算同一個', () => {
    expect(networkOf('2001:db8:1:2:aaaa::1')).toBe(networkOf('2001:db8:1:2::ffff'))
    expect(networkOf('2001:db8:1:3::1')).not.toBe(networkOf('2001:db8:1:2::1'))
    expect(networkOf('::ffff:203.0.113.9')).toBe('203.0.113.9')
  })
})
