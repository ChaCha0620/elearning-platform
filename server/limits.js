import { Problem, sha256 } from './http.js'

export const MINUTE = 60
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

/* 只存雜湊值，看不出是哪個 IP 或 Email */
const keyOf = (name, who) => `${name}:${sha256(`${name}:${who}`).slice(0, 32)}`

/**
 * 記一次並回傳有沒有超過：{ ok, wait 還要等幾秒 }。
 * 次數存在資料庫，因為同一時間可能有好幾個執行個體在跑。
 */
export async function hit(query, name, who, max, seconds) {
  const [row] = await query(
    `insert into limits (key, hits, resets_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       hits = case when limits.resets_at <= now() then 1 else limits.hits + 1 end,
       resets_at = case when limits.resets_at <= now() then excluded.resets_at else limits.resets_at end
     returning hits, greatest(1, ceil(extract(epoch from resets_at - now())))::int as wait`,
    [keyOf(name, who), seconds]
  )
  return { ok: row.hits <= max, wait: row.wait }
}

const waitText = (seconds) => (seconds > HOUR ? `${Math.ceil(seconds / HOUR)} 小時` : `${Math.ceil(seconds / MINUTE)} 分鐘`)

/** 記一次，超過就擋下來 */
export async function enforce(query, name, who, max, seconds, what = '嘗試次數太多') {
  const { ok, wait } = await hit(query, name, who, max, seconds)
  if (!ok) throw new Problem(429, 'too_many', `${what}，請 ${waitText(wait)}後再試`, { wait })
}

export const forgive = (query, name, who) => query('delete from limits where key = $1', [keyOf(name, who)])
