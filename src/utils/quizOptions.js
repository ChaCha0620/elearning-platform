/** 測驗共用：題庫的第一個選項都是正解，出題時依題號固定打散，同一題每次看到的順序都一樣 */
function hash(text) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}

/** 回傳 { options, answer }：打散後的選項，以及正解現在的位置 */
export function shuffleOptions(options, seed) {
  let state = hash(String(seed))
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const order = options.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return { options: order.map((i) => options[i]), answer: order.indexOf(0) }
}

const LETTERS = ['a', 'b', 'c', 'd']

/** 題庫的一題 [題目, 選項, 解析] 換成測驗視窗（QuizDialog）的一步 */
export function toStep([title, options, explanation], id, seed = id) {
  const shuffled = shuffleOptions(options, seed)
  return {
    id, title, explanation, lettered: true,
    options: shuffled.options.map((label, i) => ({ value: LETTERS[i], label })),
    answer: LETTERS[shuffled.answer]
  }
}

export const pick = (options, value) => options.find((o) => o.value === value)

/** 批改後的一題：題目、你的答案、正解與解析（QuizReview 用） */
export const reviewOf = ({ title, options, answer, explanation }, value) => ({
  question: title,
  yours: pick(options, value)?.label || '沒有作答',
  answer: pick(options, answer).label,
  isCorrect: value === answer,
  explanation
})

/** 答對八成算通過 */
export const passScore = (total) => Math.ceil(total * 0.8)
