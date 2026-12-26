import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { ACCOUNT_MAX, isRecordKey, RECORD_MAX } from '../src/utils/records.js'
import { accountView, requireUser } from './auth/sessions.js'
import { Problem, read } from './http.js'

const count = z.number().int().min(0).max(2 ** 31 - 1)
const syncBody = z.object({
  /* 這台裝置以為自己是誰：另一個分頁換了帳號時，才不會把紀錄寫進別人的帳號 */
  user: z.string().max(80),
  since: count,
  changes: z.array(z.object({
    key: z.string().max(80).refine(isRecordKey),
    /* 送出的人是根據哪一版改的；沒有同步過是 0 */
    base: count,
    at: z.iso.datetime(),
    data: z.unknown().refine((data) => data !== undefined)
  })).max(400).refine((list) => new Set(list.map((c) => c.key)).size === list.length)
})

/**
 * 一個請求做完送出與收回：changes 是這台裝置改過的部分，回答裡的 records 是 since 之後別的裝置改過的。
 *
 * 每次寫入都讓 users.revision 加一，並記在那一筆上。寫入前鎖住這個帳號，
 * 同一個人的兩台裝置同時送出時會排隊，不會互相蓋掉，也不會漏收。
 * 送來的版本不是最新的就不寫，改把目前的內容傳回去，由前端合併之後再送一次。
 */
export function syncRoutes({ db }) {
  const app = new Hono()

  app.post('/', bodyLimit({ maxSize: 4_000_000, onError: () => { throw new Problem(413, 'too_large', '一次送出的資料太多') } }), requireUser(db), async (c) => {
    const { user, since, changes } = await read(c, syncBody)
    const { id } = c.get('user')
    if (user !== id) throw new Problem(409, 'other_account', '這個瀏覽器換成別的帳號登入了')
    const now = new Date()

    const result = await db.tx(async (query) => {
      const [{ revision }] = await query('select revision from users where id = $1 for update', [id])
      const keys = changes.map((change) => change.key)
      const known = new Map((await query('select key, rev from records where user_id = $1 and key = any($2)', [id, keys])).map((r) => [r.key, r.rev]))

      let rev = revision
      const saved = {}
      const refused = []
      for (const { key, base, at, data } of changes) {
        if ((known.get(key) ?? 0) !== base) {
          refused.push(key)
          continue
        }
        const text = data === null ? null : JSON.stringify(data)
        if (text?.length > RECORD_MAX) throw new Problem(413, 'too_large', '有一筆資料太大，沒辦法同步', { key })
        rev += 1
        /* 時間由裝置提供，時鐘跑太快的不能一直贏 */
        const edited = new Date(Math.min(Date.parse(at), now.getTime()))
        await query(
          `insert into records (user_id, key, data, size, rev, edited_at) values ($1, $2, $3::jsonb, $4, $5, $6)
           on conflict (user_id, key) do update set data = excluded.data, size = excluded.size, rev = excluded.rev, edited_at = excluded.edited_at`,
          [id, key, text, text?.length ?? 0, rev, edited])
        saved[key] = rev
      }

      if (rev !== revision) {
        await query('update users set revision = $2 where id = $1', [id, rev])
        const [{ total }] = await query('select coalesce(sum(size), 0)::int as total from records where user_id = $1', [id])
        if (total > ACCOUNT_MAX) throw new Problem(413, 'full', '這個帳號的雲端空間滿了，請先撤回一些附圖片的作業')
      }
      const records = await query(
        `select key, data, rev, edited_at as at from records
         where user_id = $1 and (rev > $2 or key = any($3)) and not (key = any($4)) order by rev`, [id, since, refused, Object.keys(saved)])
      return { rev, saved, records }
    })
    return c.json({ ...result, user: accountView(c.get('user')) })
  })

  return app
}

/** 伺服器自己要看使用者的紀錄時用，例如確認有沒有買這門課 */
export async function readRecord(query, userId, key) {
  const [row] = await query('select data from records where user_id = $1 and key = $2', [userId, key])
  return row?.data ?? null
}
