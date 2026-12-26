import { attachDatabasePool } from '@vercel/functions'
import pg from 'pg'

/**
 * 正式環境的資料庫連線。和開發用的 local.js 是同一個介面：
 *   query(sql, params)  回傳資料列
 *   tx(work)            work(query) 裡的動作一起成功，或一起取消
 */
export function openPostgres(url) {
  /* Neon 給的網址寫 sslmode=require；明寫成 verify-full，不管 pg 升到哪一版都會驗證對方的憑證 */
  const connectionString = url.replace(/\bsslmode=(prefer|require|verify-ca)\b/, 'sslmode=verify-full')
  const pool = new pg.Pool({ connectionString, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 15_000, query_timeout: 20_000 })
  attachDatabasePool(pool) // 函式暫停前先把閒置的連線關掉
  pool.on('error', (error) => console.error('資料庫連線中斷', error.message))

  const rows = (client) => async (sql, params) => (await client.query(sql, params)).rows
  return {
    query: rows(pool),
    async tx(work) {
      const client = await pool.connect()
      let broken
      try {
        await client.query('begin')
        const result = await work(rows(client))
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback').catch((e) => { broken = e })
        throw error
      } finally {
        client.release(broken)
      }
    },
    close: () => pool.end()
  }
}
