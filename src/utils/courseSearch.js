/** 課程搜尋、篩選與排序（純函式） */
import { levelRank } from '../data/courses.js'
import { getDomain, topicOf } from '../data/domains.js'

export const priceRanges = [
  { label: '全部', min: 0, max: Infinity },
  { label: 'NT$1,000 以下', min: 0, max: 999 },
  { label: 'NT$1,000 – NT$2,000', min: 1000, max: 1999 },
  { label: 'NT$2,000 – NT$3,000', min: 2000, max: 2999 },
  { label: 'NT$3,000 以上', min: 3000, max: Infinity },
]

const ALL = '全部'

/**
 * 使用者會用的說法 → 課程資料裡實際出現的字。
 * same：同一件事的縮寫或別名，視為完全相符；near：相關主題，排在直接相符的後面。
 */
export const SYNONYMS = {
  js: { same: ['javascript'] },
  ts: { same: ['typescript'] },
  ps: { same: ['photoshop'] },
  id: { same: ['indesign'] },
  py: { same: ['python'] },
  ml: { same: ['機器學習'] },
  ai: { near: ['機器學習', '深度學習', 'nlp', '大型語言模型'] },
  llm: { same: ['大型語言模型'] },
  gpt: { same: ['大型語言模型'], near: ['ai'] },
  chatgpt: { same: ['大型語言模型'], near: ['ai'] },
  openai: { same: ['大型語言模型'], near: ['ai'] },
  claude: { same: ['大型語言模型'], near: ['ai'] },
  gemini: { same: ['大型語言模型'], near: ['ai'] },
  prompt: { same: ['大型語言模型'], near: ['ai'] },
  提示詞: { same: ['大型語言模型'], near: ['ai'] },
  copilot: { same: ['ai 協作開發'] },
  cursor: { same: ['ai 協作開發'] },
  aigc: { same: ['生成式 ai'] },
  midjourney: { same: ['生成式 ai'] },
  繪圖: { near: ['生成式 ai', '向量繪圖'] },
  n8n: { same: ['流程自動化'] },
  zapier: { same: ['流程自動化'] },
  rpa: { same: ['流程自動化'] },
  聊天機器人: { near: ['問答機器人', '大型語言模型'] },
  客服: { near: ['問答機器人', '大型語言模型'] },
  db: { same: ['資料庫'] },
  rwd: { same: ['響應式'] },
  html: { near: ['切版'] },
  html5: { same: ['html'] },
  css3: { same: ['css'] },
  reactjs: { same: ['react'] },
  vuejs: { same: ['vue'] },
  nodejs: { same: ['node.js'] },
  nextjs: { same: ['next.js'] },
  hooks: { near: ['react'] },
  excel: { near: ['樞紐分析', '報表'] },
  bi: { near: ['kpi 儀表板', '資料倉儲'] },
  powerbi: { near: ['kpi 儀表板', '資料倉儲'] },
  tableau: { near: ['kpi 儀表板', '資料倉儲'] },
  網頁設計: { near: ['切版', '官網', 'landing', '響應式', '介面設計'] },
  網站: { near: ['切版', '官網'] },
  網頁: { near: ['切版', '官網', '前端開發'] },
  寫程式: { same: ['html/css', 'javascript 核心', 'python 入門', 'node.js 後端入門'] },
  程式: { same: ['html/css', 'javascript 核心', 'python 入門', 'node.js 後端入門'] },
  資料分析: { same: ['pandas 資料', '統計與資料', 'sql 分析', '行為分析'], near: ['數據', 'kpi'] },
  數據分析: { same: ['pandas 資料', '統計與資料', 'sql 分析', '行為分析'], near: ['數據', 'kpi'] },
  人工智慧: { same: ['ai'], near: ['機器學習', '深度學習', 'nlp'] },
  修圖: { same: ['影像處理'] },
  插畫: { near: ['向量繪圖', '影像處理'] },
  插圖: { near: ['向量繪圖', '影像處理'] },
  海報: { near: ['排版原理', '影像處理', '向量繪圖'] },
  包裝: { near: ['品牌'] },
  配色: { same: ['色彩'] },
  排版: { near: ['typography', '字體'] },
  商標: { same: ['logo'] },
  ig: { same: ['instagram'] },
  貼文: { near: ['instagram'] },
  網路行銷: { near: ['行銷', '成長策略', '市場研究'] },
  廣告: { near: ['行銷', '成長策略'] },
  影片: { near: ['after effects'] },
  剪輯: { near: ['after effects'] },
  影片剪輯: { near: ['after effects'] },
  動畫: { near: ['動態設計', '微互動'] },
  架站: { near: ['切版', 'cms', '官網'] },
  手機: { near: ['app', '行動', '響應式'] },
  手機版: { near: ['響應式', '行動'] },
  使用者訪談: { same: ['訪談'] },
  會員: { near: ['登入與權限'] },
  認證: { same: ['登入與權限'] },
  資安: { near: ['登入與權限'] },
  雲端: { near: ['部署', 'docker'] },
  aws: { near: ['部署', 'docker'] },
  linux: { near: ['docker'] },
  git: { near: ['ci/cd'] },
  爬蟲: { near: ['python 入門'] },
  面試: { near: ['作品集'] },
  履歷: { near: ['作品集', '面試'] },
  求職: { near: ['作品集', '面試'] },
  轉職: { near: ['作品集', '面試'] },
  接案: { near: ['作品集', '官網', '品牌識別'] },
  副業: { near: ['作品集', '官網', '品牌識別'] },
  pm: { same: ['產品經理'] },
  產品經理: { near: ['產品策略'] },
  專案管理: { near: ['scrum', '路線圖', '產品經理'] },
  企劃: { near: ['市場研究', '需求文件', '產品策略'] }
}

/* 描述條件而不是主題的說法 */
const CONDITIONS = [
  { words: ['零基礎', '沒基礎', '新手', '初學者', '初學', '入門', '基礎'], test: (c) => c.level === '基礎' || /入門|基礎/.test(c.title), label: '基礎程度' },
  { words: ['便宜', '平價', '預算'], test: (c) => c.priceValue < 1000, label: 'NT$1,000 以下' },
  { words: ['免費'], test: (c) => c.priceValue < 1000, label: 'NT$1,000 以下', why: '目前沒有免費的課程。' }
]
/* 拿掉也不影響意思的字 */
const FILLER = /(工程師|設計師|課程|教學|怎麼學|推薦|想學|學習)/g

const isLatin = (s) => /^[\x21-\x7e]+$/.test(s)

/** 0 沒有、1 出現在字詞開頭、2 完整字詞。英文不比對字中間，避免 ux 命中 Nuxt、ps 命中 Props */
function hit(text, term) {
  if (!isLatin(term)) return text.includes(term) ? 2 : 0
  let best = 0
  for (let i = text.indexOf(term); i !== -1; i = text.indexOf(term, i + 1)) {
    const start = i === 0 || !/[a-z0-9.]/.test(text[i - 1])
    if (!start) { if (term.length >= 5) best = Math.max(best, 1); continue }
    const after = text[i + term.length]
    if (!after || !/[a-z0-9]/.test(after)) return 2
    if (term.length > 1) best = 1
  }
  return best
}

const searchable = new WeakMap()
function fieldsOf(c) {
  if (!searchable.has(c)) {
    searchable.set(c, [
      [c.title.toLowerCase(), 10],
      [[c.framework, ...(c.tags || [])].filter(Boolean).join(' / ').toLowerCase(), 6],
      [c.category.toLowerCase(), 5],
      [c.instructor || '', 5],
      [`${c.covers} / ${c.description}`.toLowerCase(), 3],
      /* 主題與對應職務：網站上看得到的說法，都要搜得到 */
      [[c.topic, ...topicOf(c).jobs].join(' / ').toLowerCase(), 2]
    ])
  }
  return searchable.get(c)
}
/* main：課名、技術、領域、講師，決定誰比較相關；extra：介紹裡提到，只用來分先後 */
const MAIN = 5
function termScore(c, term) {
  const score = { main: 0, extra: 0 }
  for (const [text, weight] of fieldsOf(c)) score[weight >= MAIN ? 'main' : 'extra'] += (weight * hit(text, term)) / 2
  return score
}
const total = (s) => s.main + s.extra
const best = (list) => list.reduce((a, b) => (total(b) > total(a) ? b : a), { main: 0, extra: 0 })

function tokenScore(c, token) {
  const { same = [], near = [] } = SYNONYMS[token] || {}
  const direct = best([token, ...same].map((t) => termScore(c, t)))
  return total(direct) ? direct : { main: 0, extra: total(best(near.map((t) => termScore(c, t)))) / 4 }
}

/* 直接輸入職務或領域的名稱時，對應的課排最前面，由基礎排到實戰 */
const plain = (s) => s.toLowerCase().replace(/\s/g, '')
function nameScore(c, keyword) {
  const { label } = getDomain(c.category)
  const names = [...topicOf(c).jobs, label, label.replace('開發', '')]
  return names.some((n) => plain(n) === plain(keyword)) ? 1000 - levelRank(c.level) * 100 : 0
}

/** 拆出主題字詞與條件：「sql 入門」→ 主題 sql、條件「基礎程度」 */
function parse(keyword) {
  /* 「不會程式」的人要找的是程式入門課；中英文相連時拆開，「ui設計」等於「ui 設計」 */
  let rest = keyword.trim().toLowerCase().replace(/不會(寫)?程式/, '新手 寫程式')
    .replace(/([\x21-\x7e])(?=[\u4e00-\u9fff])|([\u4e00-\u9fff])(?=[\x21-\x7e])/g, '$1$2 ')
  const conditions = []
  for (const cond of CONDITIONS) {
    for (const w of cond.words) {
      if (!rest.includes(w)) continue
      rest = rest.replace(w, ' ')
      if (!conditions.includes(cond)) conditions.push(cond)
    }
  }
  const strip = (s) => s.replace(FILLER, ' ').split(/[\s,，、+]+/).filter(Boolean)
  const tokens = strip(rest)
  return { conditions, tokens: tokens.length || conditions.length ? tokens : [rest.trim()].filter(Boolean) }
}

/** 相鄰字母對調、漏字、多字、錯字各算一步 */
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

/** 找不到時，猜最接近的英文字；太短或差太多就不猜 */
function correct(courses, token) {
  if (!isLatin(token) || token.length < 4) return null
  const limit = token.length >= 7 ? 2 : 1
  const words = new Set(courses.flatMap((c) => fieldsOf(c).flatMap(([t]) => t.match(/[a-z][a-z.]{2,}/g) || [])))
  let best = null
  for (const w of words) {
    if (Math.abs(w.length - token.length) > limit) continue
    const distance = editDistance(token, w)
    if (distance <= limit && (!best || distance < best.distance)) best = { w, distance }
  }
  return best && best.w
}

/**
 * 依相關程度排序的搜尋結果。
 * note：結果和輸入的字不完全一樣時，用一句話說明改用了什麼條件，不讓人猜。
 */
export function searchCourses(courses, keyword) {
  const { tokens, conditions } = parse(keyword)
  if (!tokens.length && !conditions.length) return { items: courses, note: '' }
  const notes = []

  const known = tokens.map((t) => {
    if (courses.some((c) => total(tokenScore(c, t)))) return t
    const fixed = correct(courses, t)
    if (fixed) notes.push(`找不到「${t}」，改用「${fixed}」搜尋。`)
    return fixed || t
  })
  const rank = (list, all) => list
    .map((c) => ({ c, scores: known.map((t) => tokenScore(c, t)) }))
    .filter(({ scores }) => (all ? scores.every(total) : scores.some(total)) || !known.length)
    .map(({ c, scores }) => ({
      c,
      main: scores.filter(total).length * 100 + scores.reduce((sum, s) => sum + s.main, 0) + nameScore(c, keyword),
      extra: scores.reduce((sum, s) => sum + s.extra, 0)
    }))
    /* 一樣相關的，基礎的排前面，不讓人一搜就先看到要先修的課 */
    .sort((a, b) => b.main - a.main || levelRank(a.c.level) - levelRank(b.c.level) || b.extra - a.extra || b.c.students - a.c.students)
    .map(({ c }) => c)

  const pool = courses.filter((c) => conditions.every((cond) => cond.test(c)))
  let items = rank(pool, true)
  if (items.length && conditions.length) {
    notes.push(...conditions.map((c) => c.why).filter(Boolean), `只列出${[...new Set(conditions.map((c) => c.label))].join('、')}的課程。`)
  }
  if (!items.length && known.length > 1) {
    items = rank(pool, false)
    if (items.length) notes.push('沒有同時符合全部字詞的課程，先列出部分符合的。')
  }
  if (!items.length && conditions.length && known.length) {
    items = rank(courses, true)
    if (items.length) notes.push(`沒有${conditions.map((c) => c.label).join('、')}的課程，先列出其他程度與價格。`)
  }
  return { items, note: notes.join('') }
}

export function filterCourses(courses, { keyword = '', level = ALL, domain = ALL, price = ALL } = {}) {
  const range = priceRanges.find((r) => r.label === price) || priceRanges[0]
  return searchCourses(courses, keyword).items.filter(
    (c) =>
      (level === ALL || c.level === level) &&
      (domain === ALL || c.category === domain) &&
      c.priceValue >= range.min &&
      c.priceValue <= range.max
  )
}

export const sortOptions = [
  { value: 'rating', label: '評分高到低' },
  { value: 'students', label: '學生數多到少' },
  { value: 'priceAsc', label: '價格低到高' },
  { value: 'priceDesc', label: '價格高到低' }
]

const sorters = {
  rating: (a, b) => b.rating - a.rating,
  students: (a, b) => b.students - a.students,
  priceAsc: (a, b) => a.priceValue - b.priceValue,
  priceDesc: (a, b) => b.priceValue - a.priceValue
}
export const sortCourses = (courses, by) => [...courses].sort(sorters[by])
