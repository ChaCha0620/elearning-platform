import { migrations } from './schema.js'

const LOCK = 6170_0101 // 隨便挑的數字，只用來讓同時啟動的執行個體排隊

async function currentVersion(query) {
  try {
    const [row] = await query('select version from schema_version')
    return row?.version ?? 0
  } catch (error) {
    if (error.code === '42P01') return 0 // 還沒有這張表：第一次使用
    throw error
  }
}

/** 把資料表更新到最新版；已經是最新時只多一次查詢 */
export async function migrate(db, steps = migrations) {
  if (await currentVersion(db.query) >= steps.length) return
  await db.tx(async (query) => {
    await query('select pg_advisory_xact_lock($1)', [LOCK])
    await query('create table if not exists schema_version (version integer not null)')
    const [row] = await query('select version from schema_version')
    if (!row) await query('insert into schema_version (version) values (0)')
    for (const statements of steps.slice(row?.version ?? 0)) {
      for (const sql of statements) await query(sql)
    }
    await query('update schema_version set version = greatest(version, $1)', [steps.length])
  })
}
