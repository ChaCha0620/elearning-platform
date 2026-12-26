/**
 * 檢查 AI 寫的內容。數字、課名與英文名稱都要在事實裡找得到，讀者才不會看到捏造的課程、分數或承諾；
 * 有一項不符就整份不用，畫面會改放規則寫的說明。
 */

/* 每一段最少與最多幾個字，比提示裡要求的寬 */
const LENGTHS = { analysis: [50, 200], direction: [45, 190], goal: [12, 85], why: [35, 170], tip: [25, 140], first: [35, 170], advice: [25, 130] }

const BANNED = [
  [/保證|包你|包準|穩賺|一定(?:能|會|可以)|必定|必然|百分之百|100\s*%/, '保證結果的說法'],
  [/月薪|年薪|薪水|薪資|起薪|錄取率|就業率|職缺/, '薪水、職缺或就業率'],
  [/作為\s*AI|身為\s*AI|我是\s*AI|我無法|抱歉|<\/?facts>/i, '談到自己是 AI 或提到資料的標記'],
  [/https?:|www\.|[*_#`|]|\n/, '網址、換行或 Markdown 記號'],
  [/\p{Extended_Pictographic}/u, '表情符號']
]

/* Big5 收錄了臺灣會用到的字，不在裡面的多半是簡體字；後面這些 Big5 也有，但繁體的文章不會這樣寫 */
const SIMPLIFIED = '万与价优体党圣复宁岭异怀怜惊扰据机极构柜气洁确离种网胜赶触适听坏愿么于几云'
let big5 = null
export function isTraditional(ch) {
  if (!big5) {
    const bytes = []
    for (let lead = 0xa4; lead <= 0xf9; lead++) {
      if (lead === 0xc7 || lead === 0xc8) continue
      for (let trail = 0x40; trail <= 0xfe; trail++) if (trail <= 0x7e || trail >= 0xa1) bytes.push(lead, trail)
    }
    big5 = new Set(new TextDecoder('big5').decode(Uint8Array.from(bytes)))
    for (const c of SIMPLIFIED) big5.delete(c)
  }
  return big5.has(ch)
}

const DIGITS = { 半: 0.5, 一: 1, 兩: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
const UNIT = '分鐘|小時|個月|週|天|年|倍|成|萬|元'
const NUMERALS = Object.keys(DIGITS).join('')

const plain = (text) => text.normalize('NFKC').replace(/(\d),(?=\d{3})/g, '$1')

/** 文字裡的所有數量：[數字, 單位]，沒有單位時是空字串；「兩週」這種中文數字也算，「一週三次」說的是頻率就不算 */
const amounts = (text) => [
  ...[...text.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(${UNIT}|分|門|章|步|題|項|%)?`, 'g'))].map(([, n, unit = '']) => [Number(n), unit]),
  ...[...text.matchAll(new RegExp(`(?<![每這那同某有第統單唯之])(?!一[天週]\\s*[\\d${NUMERALS}])([${NUMERALS}]+)\\s*(${UNIT})(?!不變)`, 'g'))].map(([, n, unit]) => [DIGITS[n] ?? NaN, unit])
]
/* 30 分鐘也可以寫成半小時 */
const eitherUnit = ([n, unit]) => [[n, unit], ...(unit === '分鐘' ? [[n / 60, '小時']] : unit === '小時' ? [[n * 60, '分鐘']] : [])]
const words = (text) => text.toLowerCase().match(/[a-z][a-z0-9]+/g) || []

/** 一段文字裡有哪些問題；facts 是交給 AI 的事實 */
function problemsOf(field, text, facts) {
  const problems = []
  const [min, max] = LENGTHS[field]
  const size = text.replace(/\s/g, '').length
  if (size < min || size > max) problems.push(`${field} 有 ${size} 個字，${size < min ? '太短' : '太長'}`)
  for (const [pattern, what] of BANNED) if (pattern.test(text)) problems.push(`${field} 出現${what}`)

  const odd = [...new Set(text)].filter((ch) => /[\u3400-\u9fff]/.test(ch) && !isTraditional(ch))
  if (odd.length) problems.push(`${field} 有簡體字：${odd.join('')}`)

  const has = ([n, unit]) => facts.amounts.some(([value, u]) => value === n && (!unit || u === unit))
  for (const amount of amounts(plain(text))) if (!has(amount)) problems.push(`${field} 的「${amount.join(' ').replace('NaN', '幾')}」不在事實裡`)

  for (const [, name] of plain(text).matchAll(/[「『《]([^」』》]+)[」』》]/g)) {
    if (!name.split(/[、,]/).every((part) => facts.text.includes(part.trim()))) problems.push(`${field} 的「${name}」不是事實裡的名稱`)
  }
  for (const word of new Set(words(plain(text)))) if (!facts.words.has(word)) problems.push(`${field} 的「${word}」不在事實裡`)
  return problems
}

/* 資料攤平成一段一段文字：[欄位, 文字] */
const textsOf = (data) => Object.entries(data).flatMap(([field, value]) =>
  (Array.isArray(value) ? value.flatMap((item) => Object.entries(item)) : [[field, value]])).filter(([field]) => field in LENGTHS)

/** 整份內容的問題，沒有問題時是空陣列。ids 是每一步（或每項能力）該有的代號與順序 */
export function problemsIn(data, facts, ids = null) {
  const visible = plain(facts.replace(/（(?:id|key) [^）]+）/g, ''))
  const known = { text: visible, words: new Set(words(visible)), amounts: amounts(visible).flatMap(eitherUnit) }
  const problems = textsOf(data).flatMap(([field, text]) => problemsOf(field, text, known))
  const list = data.steps || data.gaps
  if (ids && (list.length !== ids.length || list.some((item, i) => (item.id ?? item.key) !== ids[i]))) problems.unshift(`應該依序寫 ${ids.join('、')}，不多也不少`)
  return problems
}

const HAN = '\\u3400-\\u9fff'
const tidyText = (text) => text.trim().replaceAll('您', '你')
  .replace(new RegExp(`([${HAN}])([A-Za-z0-9])`, 'g'), '$1 $2').replace(new RegExp(`([A-Za-z0-9%])([${HAN}])`, 'g'), '$1 $2')

/** 排版和全站一致：中文和英文、數字之間空一格 */
export const tidy = (data) => Object.fromEntries(Object.entries(data).map(([field, value]) => [
  field, Array.isArray(value) ? value.map(tidy) : typeof value === 'string' ? tidyText(value) : value
]))
