/** 密碼只存 scrypt 雜湊與隨機鹽值。強度寫在每一筆裡，以後調高時，下次登入會自動換新 */
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

/* OWASP 建議的組合之一：每次用掉 32 MB 記憶體，暴力破解的成本高，函式也負擔得起（測試會調低，才不用等） */
export const COST = { N: 2 ** 15, r: 8, p: 3 }

/* 全形與半形算同一個字，在哪一種輸入法打密碼都一樣 */
const derive = (password, salt, cost) => new Promise((resolve, reject) => {
  scrypt(password.normalize('NFKC'), salt, 32, { ...cost, maxmem: 64 * 1024 * 1024 }, (error, key) => (error ? reject(error) : resolve(key)))
})

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const key = await derive(password, salt, COST)
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64url'), key.toString('base64url')].join('$')
}

const parse = (stored) => {
  const [, N, r, p, salt, key] = stored.split('$')
  return { cost: { N: Number(N), r: Number(r), p: Number(p) }, salt: Buffer.from(salt, 'base64url'), key: Buffer.from(key, 'base64url') }
}

let decoy
/** stored 是空的（沒有這個帳號）時一樣算一次，從花的時間看不出帳號存不存在 */
export async function verifyPassword(password, stored) {
  const { cost, salt, key } = parse(stored || (decoy ??= await hashPassword(randomBytes(16).toString('hex'))))
  return timingSafeEqual(await derive(password, salt, cost), key) && Boolean(stored)
}

export const isOutdated = (stored) => Object.entries(parse(stored).cost).some(([name, value]) => value !== COST[name])
