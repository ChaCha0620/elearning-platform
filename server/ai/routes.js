import { Hono } from 'hono'
import { currentUser } from '../auth/sessions.js'
import { clientIp, Problem, read, sha256 } from '../http.js'
import { DAY, enforce, hit } from '../limits.js'
import { problemsIn, tidy } from './check.js'
import { inputs } from './input.js'
import { messageOf, system, tasks } from './tasks.js'

/* 提示或檢查規則改了就加一，之前存的說明會重寫 */
const VERSION = 1
/* 每人每天可以請 AI 寫幾份新的；沒有登入時用 IP 算 */
const PER_DAY = { member: 20, guest: 10 }
/* 整件事最多花多久，含沒通過檢查重寫的那一次 */
const DEADLINE = 50_000
const ATTEMPTS = 2
const KEEP_DAYS = 180

/**
 * 由 AI 說明推薦的原因與學習建議：POST /ai/career、/ai/course、/ai/gaps。
 * 分數與推薦由規則決定（src/utils/），這裡只負責寫成文章；同樣的事實寫過一次就存起來，不分是誰問的。
 */
export function aiRoutes({ db, ai, config }) {
  const app = new Hono()
  if (!ai) return app
  const { query } = db
  /* 正在寫的，同樣的內容一起等，不要付兩次錢 */
  const writing = new Map()

  async function compose(kind, id, { task, input, facts }) {
    const signal = AbortSignal.timeout(DEADLINE)
    const ids = task.ids?.(input)
    let problems = []
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      const budget = await hit(query, 'ai', 'everyone', config.ai.dailyLimit, DAY)
      if (!budget.ok) throw new Problem(503, 'ai_quota', '今天的 AI 額度用完了，明天再試')
      const raw = await ai.write({ system, message: messageOf(task.brief(input), facts, problems), schema: task.schema, signal }).catch(unavailable)
      const data = raw && tidy(raw)
      problems = data ? problemsIn(data, facts, ids) : ['沒有照格式寫完']
      if (!problems.length) {
        await query('insert into ai_texts (id, kind, data) values ($1, $2, $3) on conflict (id) do nothing', [id, kind, JSON.stringify(data)])
        return data
      }
      console.warn(`AI 說明（${kind}）第 ${attempt} 次沒有通過檢查：${problems.join('；')}`)
    }
    throw new Problem(502, 'ai_failed', 'AI 這次沒有寫好，可以再試一次')
  }

  for (const [kind, task] of Object.entries(tasks)) {
    app.post(`/${kind}`, async (c) => {
      const input = await read(c, inputs[kind])
      const facts = task.facts(input)
      if (!facts) throw new Problem(400, 'bad_request', '資料還不夠，沒有可以說明的內容')
      const id = sha256([VERSION, ai.model, kind, facts].join('\n'))
      const [saved] = await query('select data from ai_texts where id = $1', [id])
      if (saved) return c.json(saved.data)

      const user = await currentUser(c, query)
      await enforce(query, 'ai', user?.id ?? clientIp(c, config.trustProxy), user ? PER_DAY.member : PER_DAY.guest, DAY, '今天請 AI 寫太多次了')
      if (!writing.has(id)) writing.set(id, compose(kind, id, { task, input, facts }).finally(() => writing.delete(id)))
      return c.json(await writing.get(id))
    })
  }
  return app
}

/* 連不上、太慢或金鑰有問題：原因記在伺服器的紀錄，畫面只說現在不能用 */
function unavailable(error) {
  console.error('AI 沒有回應', error.status ?? '', error.name, error.message)
  throw new Problem(503, 'ai_unavailable', '現在連不上 AI，請稍後再試')
}

export const clearOldTexts = (query) => query('delete from ai_texts where created_at < now() - make_interval(days => $1)', [KEEP_DAYS])
