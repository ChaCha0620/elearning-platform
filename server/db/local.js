import { PGlite } from '@electric-sql/pglite'

/**
 * 開發與測試用的資料庫：跑在同一個程式裡的 Postgres，不用另外安裝或註冊。
 * dir 是存放的資料夾，不給就只放在記憶體。只有開發工具會載入這個檔案，不會部署出去。
 */
export async function openLocal(dir) {
  const lite = await PGlite.create(dir)
  const rows = (client) => async (sql, params) => (await client.query(sql, params)).rows
  return {
    query: rows(lite),
    tx: (work) => lite.transaction((client) => work(rows(client))),
    close: () => lite.close()
  }
}
