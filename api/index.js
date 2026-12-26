/** Vercel 的進入點：/api 底下的請求都交給同一個後端（對應規則在 vercel.json） */
import { createServer } from '../server/index.js'

export default createServer()
