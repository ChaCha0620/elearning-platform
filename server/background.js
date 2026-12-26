import { waitUntil } from '@vercel/functions'

/** 回答之後才做的事。在 Vercel 上要登記，函式才不會在做完之前就暫停；測試時可以用 c.env.later 等它做完 */
export function background(c, promise) {
  const task = promise.catch((error) => console.error('背景工作失敗', error.message))
  c.env?.later?.(task)
  waitUntil(task)
}
