/**
 * 適配度（純函式）：全站共用同一套規則，課程卡、路徑頁、課程頁與推薦排序的分數都從這裡來。
 *
 * 五個條件各有比重，沒有資料的條件不列入計算：
 *   興趣 30  想學的領域與技術          缺口 30  能補多少你還不夠的能力
 *   程度 20  課程程度與你的距離        先修 20  還缺幾門先修課
 *   時間 10  照你每週的時間要幾週上完
 */
import { courses, getCourse, levelRank } from '../data/courses.js'
import { getDomain } from '../data/domains.js'
import { coursePathImpact, pathSkills } from '../data/skills.js'
import { spaced } from './format.js'

export const userLevels = [
  { value: 0, label: '新手', desc: '完全新手，想從頭學起' },
  { value: 1, label: '懂基礎', desc: '懂基礎，想學得更深' },
  { value: 2, label: '有經驗', desc: '有經驗，想直接做專案' }
]

/** 能力自評：分數是起點，完成課程後再往上加 */
export const selfRatings = [
  { value: 0, label: '沒學過' },
  { value: 25, label: '學過一點' },
  { value: 50, label: '能獨立做' },
  { value: 75, label: '很熟悉' }
]
/** 某個分數落在自評的哪一格 */
export const ratingOf = (score) => selfRatings.findLast((r) => score >= r.value)
/* 沒有逐項自評時，用整體程度推估起點 */
const LEVEL_BASE = [0, 25, 50]
/* 反過來，幾項能力的平均分數對應到哪個程度 */
export const levelOfScore = (score) => (score < 15 ? 0 : score < 45 ? 1 : 2)

export const verdicts = [
  { min: 80, label: '很適合你', color: '#1A5C3A', tint: '#EAFAF1' },
  { min: 60, label: '適合', color: '#2D5F97', tint: '#EEF2F7' },
  { min: 40, label: '可以考慮', color: '#92600A', tint: '#FFF9EC' },
  { min: 0, label: '先不建議', color: '#666666', tint: '#F3F4F6' }
]

export const weeksFor = (hours, perWeek) => Math.max(1, Math.ceil(hours / perWeek))

export const hasPrefs = (prefs) => Boolean(prefs && (prefs.domains?.length || prefs.skills?.length || prefs.level != null))

/**
 * 在某個領域的程度（對應 userLevels），還不知道時是 null。
 * 每個領域分開記在 prefs.levels：設計很熟的人，前端可以是新手。選了方向之後，沒提過的領域當作新手。
 */
export function levelIn(prefs, path) {
  const { domains = [], level = null, levels = {} } = prefs || {}
  if (levels[path] != null) return levels[path]
  return !domains.length || domains.includes(path) ? level : 0
}

/* 「都可以」的人只說了整體程度，不知道指的是哪個領域 */
const isStated = (prefs, path) => prefs?.levels?.[path] != null || Boolean(prefs?.domains?.includes(path))

/** 某項能力的起點分數：逐項自評優先，其次是這個領域的整體程度 */
export function baseScore(path, key, { prefs, selfSkills = {} } = {}) {
  return selfSkills[`${path}.${key}`] ?? (isStated(prefs, path) ? LEVEL_BASE[levelIn(prefs, path)] : 0) ?? 0
}

/** 這門課主要教的能力 { id, key, impact }：加分最多的，以及有它一半以上的；其他只是順便用到 */
export function mainSkills(course) {
  const { key: path } = getDomain(course.category)
  const impact = Object.entries(coursePathImpact[course.id]?.[path] || {})
  const most = Math.max(0, ...impact.map(([, n]) => n))
  return impact.filter(([, n]) => n >= most / 2).sort((a, b) => b[1] - a[1]).map(([key, n]) => ({ id: `${path}.${key}`, key, impact: n }))
}

/** 對這門課來說的程度：主要的能力評過分就看分數，沒評過就看這個領域整體的程度 */
export function levelFor(course, { prefs, selfSkills = {}, dimensionsOf } = {}) {
  const { key: path } = getDomain(course.category)
  const skills = mainSkills(course)
  if (!dimensionsOf || !skills.some((s) => selfSkills[s.id] != null)) return levelIn(prefs, path)
  const now = Object.fromEntries(dimensionsOf(path).map((d) => [d.key, d.current]))
  return levelOfScore(skills.reduce((sum, s) => sum + s.impact * now[s.key], 0) / skills.reduce((sum, s) => sum + s.impact, 0))
}

/** 'frontendDev.javascript' → 能力名稱 */
export function skillLabel(id) {
  const [path, key] = id.split('.')
  return pathSkills[path]?.dimensions.find((d) => d.key === key)?.label || ''
}

/** 這些課的所有先修（含先修的先修），不含自己 */
export function ancestorsOf(ids) {
  const found = new Set()
  const visit = (id) => getCourse(id).requires.forEach((r) => { if (!found.has(r)) { found.add(r); visit(r) } })
  ids.forEach(visit)
  return found
}

/** 二選一的主題（React 與 Vue）：已經在學其中一個、也沒說想換，就回傳在學的那一個 */
function chosenInstead(course, { ownedIds = [], known = [], prefs = null } = {}) {
  const either = getDomain(course.category).either || []
  if (!either.includes(course.topic)) return ''
  const topics = new Set([...ownedIds, ...known].map((id) => getCourse(id).topic))
  if (topics.has(course.topic) || likes(course, prefs)) return ''
  return either.find((t) => topics.has(t)) || ''
}

/**
 * 每一門先修課目前的狀況：owned 已擁有／known 你說會了／assumed 依程度推測會了／missing 還沒學過。
 * 學到後面的人一定學過前面，所以已擁有課程的先修也視為具備。
 */
export function prereqStatus(course, user = {}) {
  const { ownedIds = [], known = [], prefs = null } = user
  const covered = ancestorsOf([...ownedIds, ...known])
  return course.requires.map((id) => {
    const c = getCourse(id)
    const assumed = isStated(prefs, getDomain(c.category).key) && levelFor(c, user) > levelRank(c.level) && !chosenInstead(c, user)
    const status = ownedIds.includes(id) ? 'owned' : known.includes(id) || covered.has(id) ? 'known' : assumed ? 'assumed' : 'missing'
    return { course: c, status }
  })
}

export const missingPrereqs = (course, user) =>
  prereqStatus(course, user).filter((p) => p.status === 'missing').map((p) => p.course)

/* 課程目錄本身就照教學順序排，每個主題的入門課在最前面 */
const place = new Map(courses.map((c, i) => [c.id, i]))

/** 建議的學習順序：先修在前，其次由基礎到實戰，同一級照課程目錄。同樣的課不管怎麼選到的，順序都一樣 */
export function inOrder(list) {
  const left = [...list].sort((a, b) => levelRank(a.level) - levelRank(b.level) || place.get(a.id) - place.get(b.id))
  const ids = new Set(list.map((c) => c.id))
  const placed = new Set()
  const out = []
  while (left.length) {
    const i = Math.max(0, left.findIndex((c) => [...ancestorsOf([c.id])].every((r) => !ids.has(r) || placed.has(r))))
    const [next] = left.splice(i, 1)
    placed.add(next.id)
    out.push(next)
  }
  return out
}

/** 上完這門課，各項能力可以增加多少（不超過目標）；由多到少 */
export function gapGains(course, dimensionsOf, wanted = null) {
  return Object.entries(coursePathImpact[course.id] || {})
    .flatMap(([path, impact]) => dimensionsOf(path).map((d) => ({ id: `${path}.${d.key}`, label: d.label, gain: Math.min(Math.round((impact[d.key] || 0) * (1 - d.base / 100)), d.gap) })))
    .filter((g) => g.gain > 0 && (!wanted || wanted.has(g.id)))
    .sort((a, b) => b.gain - a.gain)
}

/* 這門課有沒有教到其中任何一項能力，不管你還差多少 */
const trains = (course, wanted) =>
  Object.entries(coursePathImpact[course.id] || {}).some(([path, impact]) => Object.keys(impact).some((key) => impact[key] > 0 && wanted.has(`${path}.${key}`)))

const text = (c) => [c.title, c.description, c.covers, c.framework, c.topic, ...(c.tags || [])].filter(Boolean).join(' ').toLowerCase()

/** 英文以完整單字比對，避免 ui 命中 build、ts 命中 components；中文直接比對 */
export function matchesKeyword(source, keyword) {
  const kw = keyword.toLowerCase()
  if (!/^[\x20-\x7e]+$/.test(kw)) return source.includes(kw)
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(source)
}

/** 這門課用到了哪一項你指定想學的技術 */
function likes(course, prefs) {
  const source = text(course)
  return (prefs?.interests || []).find((t) => t.keywords.some((k) => matchesKeyword(source, k)))
}

/* 滿分的加分量：大約是一門主題課對該能力的加分 */
const FULL_GAIN = 40

/**
 * 計算一門課對使用者的適配度；沒有任何條件時回傳 null。
 * user：{ prefs, selfSkills, known, ownedIds, completedIds, dimensionsOf(path) }，dimensionsOf 見 skillAnalysis.js
 * 回傳 { percent, verdict, criteria: [{ key, label, ok, text }], missing }
 */
export function fitOf(course, user) {
  const { prefs, dimensionsOf } = user
  if (!hasPrefs(prefs)) return null
  const criteria = []
  const add = (key, label, weight, value, ok, note) => criteria.push({ key, label, weight, value, ok, text: note })
  let cap = 99

  /* 興趣 */
  const domain = getDomain(course.category)
  const wantedDomains = prefs.domains || []
  if (wantedDomains.length) {
    const instead = chosenInstead(course, user)
    if (!wantedDomains.includes(domain.key)) {
      const related = wantedDomains.find((k) => Object.values(coursePathImpact[course.id]?.[k] || {}).some((v) => v >= 10))
      cap = related ? 55 : 25
      add('interest', '興趣', 30, related ? 0.4 : 0, false,
        related ? `屬於${spaced(domain.label)}，但也能增加${spaced(getDomain(related).label)}的能力` : `不在你想學的${spaced(wantedDomains.map((k) => getDomain(k).label).join('、'))}裡`)
    } else if (instead) {
      cap = 59
      add('interest', '興趣', 30, 0.4, false, `你已經在學 ${instead}，和 ${course.topic} 擇一就好`)
    } else {
      /* 有指定技術時，用得到的課排在前面；情境題的關鍵字只微調順序 */
      const source = text(course)
      const hit = likes(course, prefs)
      const hints = (prefs.hints || []).filter((k) => matchesKeyword(source, k)).length
      const value = prefs.interests?.length ? (hit ? 0.85 : 0.5) + Math.min(0.15, hints * 0.05) : 1
      add('interest', '興趣', 30, value, true, hit ? `會用到你想學的「${hit.label}」` : `屬於你想學的${spaced(domain.label)}`)
    }
  }

  /* 缺口：有指定想加強的能力就只看那幾項，否則看所選領域離目標最遠的能力 */
  const wanted = prefs.skills?.length
    ? new Set(prefs.skills)
    : wantedDomains.length ? new Set(wantedDomains.flatMap((p) => dimensionsOf(p).map((d) => `${p}.${d.key}`))) : null
  if (wanted) {
    const gains = gapGains(course, dimensionsOf, wanted)
    const total = gains.reduce((s, g) => s + g.gain, 0)
    add('gap', '缺口', 30, Math.min(1, total / FULL_GAIN), gains.length > 0,
      gains.length ? `補強「${gains[0].label}」，約 +${gains[0].gain} 分`
        : trains(course, wanted) ? '這部分的能力你已經達標'
          : prefs.skills?.length ? '不會補到你想加強的能力' : `不會增加${spaced(wantedDomains.map((k) => getDomain(k).label).join('、'))}的能力`)
  }

  /* 只知道程度時資訊太少，不給高分 */
  if (!criteria.length) cap = 75

  /* 程度：在學的課已經用到這門的內容，就不用再回頭買；先修都學完了，難一級也是剛好接著學 */
  const level = levelFor(course, user)
  const learned = new Set([...(user.completedIds || []), ...(user.known || [])])
  const harder = level != null && levelRank(course.level) > level
  const next = harder && course.requires.length > 0 && course.requires.every((id) => learned.has(id))
  const distance = level == null || next ? 0 : levelRank(course.level) - level
  if (ancestorsOf([...(user.ownedIds || []), ...(user.known || [])]).has(course.id)) {
    add('level', '程度', 20, 0, false, '你在學的課已經用到這些內容')
    cap = Math.min(cap, 39)
  } else if (level != null) {
    add('level', '程度', 20, [1, 0.45, 0][Math.abs(distance)], distance === 0,
      next ? '先修都學完了，剛好接著學'
        : distance === 0 ? `${course.level}程度剛好`
          : distance > 0 ? (distance === 1 ? '比你現在的程度難一些' : '比你現在的程度難很多')
            : (distance === -1 ? '有一部分你可能已經會了' : '對你來說可能太簡單'))
    if (distance) cap = Math.min(cap, Math.abs(distance) === 2 ? 39 : 79)
  }

  /* 先修 */
  const missing = missingPrereqs(course, user)
  add('prereq', '先修', 20, course.requires.length ? 1 - missing.length / course.requires.length : 1, !missing.length,
    missing.length ? `建議先學「${missing[0].title}」${missing.length > 1 ? `等 ${missing.length} 門` : ''}`
      : course.requires.length ? '先修內容都具備了' : '不需要先修')
  if (missing.length) cap = Math.min(cap, missing.length > 1 || distance > 0 ? 59 : 79)

  /* 時間 */
  if (prefs.hours) {
    const weeks = weeksFor(course.hours, prefs.hours)
    add('time', '時間', 10, weeks <= 2 ? 1 : weeks <= 4 ? 0.6 : 0.2, weeks <= 4, `每週 ${prefs.hours} 小時，約 ${weeks} 週上完`)
  }

  const weight = criteria.reduce((s, c) => s + c.weight, 0)
  const score = criteria.reduce((s, c) => s + c.weight * c.value, 0) / weight
  const percent = Math.max(5, Math.min(cap, Math.round(score * 100)))
  return { percent, verdict: verdicts.find((v) => percent >= v.min), criteria, missing }
}

/**
 * 依適配度排序；沒有條件時維持原順序。
 * 已擁有或已經會的課沒有分數，排在最後。top 是第一名，適配度不到 60 就不標「最推薦」。
 */
export function rankByFit(list, user) {
  const skip = new Set([...(user.ownedIds || []), ...(user.known || [])])
  const items = list.map((course) => ({ course, fit: skip.has(course.id) ? null : fitOf(course, user) }))
  if (!hasPrefs(user.prefs)) return { items, top: null }
  items.sort((a, b) => (b.fit?.percent ?? -1) - (a.fit?.percent ?? -1) || levelRank(a.course.level) - levelRank(b.course.level))
  return { items, top: items[0]?.fit?.percent >= 60 ? items[0].course.id : null }
}

/* 比使用者程度低的課視為已經會了，除非他說想加強這項能力 */
function belowLevel(course, user) {
  const level = levelFor(course, user)
  if (level == null || levelRank(course.level) >= level) return false
  const { key: path } = getDomain(course.category)
  const [main] = Object.entries(coursePathImpact[course.id]?.[path] || {}).sort((x, y) => y[1] - x[1])
  return !user.prefs?.skills?.includes(`${path}.${main?.[0]}`)
}

/**
 * 依適配度挑出建議的模組：從最適合的開始，缺的先修一起帶進來，最後依學習順序排列。
 * 二選一的主題（例如 React 與 Vue）只取其中一個。這只是起點，使用者可以自由增減。
 */
export function suggestModules(user, { domain = null, count = 3 } = {}) {
  const { items } = rankByFit(courses.filter((c) => !domain || getDomain(c.category).key === domain), user)
  const fitting = items.filter((i) => i.fit?.percent >= 40 && !chosenInstead(i.course, user))
  const suitable = fitting.filter((i) => !belowLevel(i.course, user))
  const picked = new Map()
  for (const { course, fit } of suitable.length ? suitable : fitting) {
    if (picked.size >= count) break
    if (picked.has(course.id)) continue
    const either = getDomain(course.category).either || []
    const clash = either.includes(course.topic) && [...picked.values()].some((c) => either.includes(c.topic) && c.topic !== course.topic)
    const missing = fit.missing.filter((m) => !picked.has(m.id))
    if (clash || picked.size + missing.length + 1 > count) continue
    ;[...missing, course].forEach((c) => picked.set(c.id, c))
  }
  return inOrder([...picked.values()])
}

/** 使用者的選課條件，用一小段文字表示；各領域程度不同時，程度跟著領域寫 */
export function describePrefs(prefs) {
  if (!hasPrefs(prefs)) return []
  const { domains = [] } = prefs
  const levels = domains.length ? domains.map((d) => levelIn(prefs, d)) : [prefs.level]
  const same = levels.every((l) => l === levels[0])
  return [
    ...domains.map((d, i) => [getDomain(d).label, !same && userLevels[levels[i]]?.label].filter(Boolean).join('・')),
    same && userLevels[levels[0]]?.label,
    ...(prefs.skills || []).map(skillLabel),
    ...(prefs.interests || []).map((t) => t.label),
    prefs.hours && `每週 ${prefs.hours} 小時`
  ].filter(Boolean)
}
