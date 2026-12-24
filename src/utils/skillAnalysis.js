/** 能力分數、缺口與建議的計算（純函式）；enrolled 為 learning store 的 enrolledCourses */
import { courses } from '../data/courses.js'
import { coursePathImpact, pathSkills, pathTargets } from '../data/skills.js'
import { baseScore, gapGains, rankByFit } from './fit.js'

const impactOf = (courseId, path) => coursePathImpact[courseId]?.[path] || {}

/* 等級的分界 */
export const skillLevels = [
  { min: 90, label: '大師' },
  { min: 70, label: '精通' },
  { min: 45, label: '熟練' },
  { min: 20, label: '初學' },
  { min: 0, label: '入門' }
]
export const getSkillLevel = (score) => skillLevels.find((l) => score >= l.min)

/* 上過的課在某項能力累積的分數 */
const earnedFrom = (enrolled, path, key) => enrolled.reduce((s, c) => s + ((impactOf(c.id, path)[key] || 0) * c.progress) / 100, 0)

/**
 * 領域下各項能力的目前分數、目標與缺口。
 * 起點是自評（沒有就是 0），完成課程後往上加；已經會的部分不重複計分。
 */
export function getPathDimensions(path, enrolled = [], user = {}) {
  return pathSkills[path].dimensions.map(({ key, label }) => {
    const base = baseScore(path, key, user)
    const earned = Math.min(earnedFrom(enrolled, path, key), 100)
    const current = Math.round(base + earned * (1 - base / 100))
    const target = pathTargets[path][key]
    return {
      key, label, base, earned, current, target,
      gap: Math.max(target - current, 0),
      pct: Math.min(Math.round((current / target) * 100), 100),
      level: getSkillLevel(current)
    }
  })
}

/**
 * 把「現在的程度」換算成起點分數：扣掉上過的課已經給的部分，才不會重複計算。
 * 套用之後，目前分數就等於 score；上過的課給得更多時，維持原本的分數。
 */
export const startingPoint = (score, earned = 0) =>
  (earned >= 100 ? 0 : Math.max(0, Math.round(((score - earned) / (1 - earned / 100)) * 10) / 10))

/** 測驗或自評的分數（{ '領域.能力': 現在的分數 }）全部換算成起點 */
export const toStartingPoints = (scores = {}, enrolled = []) =>
  Object.fromEntries(Object.entries(scores).map(([id, score]) => [id, startingPoint(score, earnedFrom(enrolled, ...id.split('.')))]))

export function getPathMastery(dimensions) {
  if (!dimensions.length) return 0
  return Math.round(dimensions.reduce((s, d) => s + d.current, 0) / dimensions.length)
}

/** 缺口最大的前 3 項 */
export function getTopGaps(dimensions) {
  return dimensions.filter((d) => d.gap > 0).sort((a, b) => b.gap - a.gap).slice(0, 3)
}

const remainHours = (c) => Math.round((c.totalHours - c.doneHours) * 10) / 10

/** 完成剩餘進度後，該能力預估還會增加的分數；base 是自評的起點分數 */
export function getEstimatedGain(course, path, skillKey, base = 0) {
  return Math.round(((impactOf(course.id, path)[skillKey] || 0) * (100 - course.progress) * (100 - base)) / 10000)
}

/** 進行中、而且會增加這個領域能力的課；boost 是最能強化的那一項 */
export function getPathInProgress(path, enrolled) {
  return enrolled.filter((c) => c.status === 'in-progress').flatMap((c) => {
    const impact = impactOf(c.id, path)
    const top = pathSkills[path].dimensions.reduce((a, b) => ((impact[b.key] || 0) > (impact[a.key] || 0) ? b : a))
    return impact[top.key] >= 5 ? [{ ...c, hoursLeft: remainHours(c), boost: top.label }] : []
  })
}

/** 對某項技能有明顯幫助的進行中課程（最多 2 門） */
export function getHelpfulCourses(path, skillKey, enrolled) {
  return enrolled.filter((c) => c.status === 'in-progress' && (impactOf(c.id, path)[skillKey] || 0) >= 5).slice(0, 2)
}

/**
 * 還沒擁有的課裡，最能補某個領域（或其中一項能力）的幾門；和選課頁用同一套適配度排序。
 * 只看這個領域：想學的方向換成 path，想加強的能力換成指定的那一項，或差距最大的三項。
 * 回傳 [{ course, fit, gain, gains }]：gains 先列想加強的能力，gain 是那幾項的加總
 */
export function getCoursesForGap(path, { enrolled = [], user = {}, skillKey = null, count = 3 } = {}) {
  const dimensions = getPathDimensions(path, enrolled, user)
  const wanted = new Set((skillKey ? [skillKey] : getTopGaps(dimensions).map((d) => d.key)).map((key) => `${path}.${key}`))
  const { prefs } = user
  const context = {
    ...user, ownedIds: enrolled.map((c) => c.id), dimensionsOf: (p) => (p === path ? dimensions : []),
    prefs: { level: null, levels: prefs?.levels, ...(prefs?.domains?.includes(path) && prefs), domains: [path], skills: [...wanted] }
  }
  return rankByFit(courses.filter((c) => coursePathImpact[c.id]?.[path]), context).items
    .filter((i) => i.fit)
    .map(({ course, fit }) => {
      const gains = gapGains(course, context.dimensionsOf).sort((a, b) => wanted.has(b.id) - wanted.has(a.id))
      return { course, fit, gains, gain: gains.reduce((s, g) => s + (wanted.has(g.id) ? g.gain : 0), 0) }
    })
    .filter((r) => r.gain >= 5)
    .sort((a, b) => b.fit.percent - a.fit.percent || b.gain - a.gain)
    .slice(0, count)
}

/** 依學習狀態產生的缺口補強建議 */
export function getGapAdvice(path, dimension, enrolled) {
  const { key: subSkillKey, label: dimLabel, current, target, gap, base = 0 } = dimension

  const related = enrolled.filter((c) => {
    const impact = coursePathImpact[c.id]?.[path]
    return impact && (impact[subSkillKey] || 0) >= 5
  })
  const completed = related.filter((c) => c.status === 'completed')
  const inProgress = related.filter((c) => c.status === 'in-progress')
  const notStarted = related.filter((c) => c.status === 'not-started')
  const completedBasics = completed.filter((c) => c.level === '基礎')
  const completedAdvanced = completed.filter((c) => c.level === '進階')

  /* 計算進行中課程可帶來的預估提升 */
  let potentialGain = 0
  const gainDetails = []
  inProgress.forEach((c) => {
    const gain = getEstimatedGain(c, path, subSkillKey, base)
    if (gain > 0) {
      potentialGain += gain
      gainDetails.push({ title: c.title, gain, remainHours: remainHours(c) })
    }
  })

  /* 計算未開始課程可帶來的提升 */
  let notStartedGain = 0
  notStarted.forEach((c) => { notStartedGain += getEstimatedGain(c, path, subSkillKey, base) })

  if (related.length === 0) {
    return '還沒有相關課程，可以從建議的課開始。'
  }

  if (inProgress.length > 0 && completedBasics.length === 0) {
    const detail = gainDetails.map((d) => `「${d.title}」完成後預估 +${d.gain} 分（剩餘 ${d.remainHours} 小時）`).join('；')
    return `目前缺口 ${gap} 分。${detail}。建議先完成進行中的課程，打好根基再進入進階內容。`
  }

  if (completedBasics.length > 0 && completedAdvanced.length === 0) {
    if (inProgress.length > 0) {
      const detail = gainDetails.map((d) => `「${d.title}」→ 預估 +${d.gain} 分（剩 ${d.remainHours} 小時）`).join('；')
      const afterGain = Math.min(current + potentialGain, 100)
      const remainGap = Math.max(target - afterGain, 0)
      return `你已完成 ${completedBasics.length} 門基礎課程。${detail}。完成後預估可達 ${afterGain} 分${remainGap > 0 ? `，仍差 ${remainGap} 分須透過進階課程補足` : '，即可達標'}。`
    }
    return `你已完成 ${completedBasics.length} 門基礎課程（目前 ${current} 分），距離目標還差 ${gap} 分。建議選修進階課程來補強「${dimLabel}」的實務應用能力。`
  }

  if (completedAdvanced.length > 0) {
    if (notStarted.length > 0) {
      return `你已完成基礎＋進階共 ${completed.length} 門課程（目前 ${current} 分）。還有 ${notStarted.length} 門已購課程未開始，預估可再提升 ${notStartedGain} 分。建議安排學習時間以達成目標 ${target} 分。`
    }
    if (current < target * 0.7) {
      return `你已完成 ${completed.length} 門相關課程（目前 ${current} 分），距目標還差 ${gap} 分。這些課程對「${dimLabel}」的著墨較少，建議加選以它為主題的課程。`
    }
    return `你在「${dimLabel}」已具備紮實實力（${current} 分），距目標僅差 ${gap} 分。建議透過實戰專案課程或跨領域整合來突破瓶頸。`
  }

  if (inProgress.length > 0) {
    const detail = gainDetails.map((d) => `「${d.title}」→ +${d.gain} 分（剩 ${d.remainHours} 小時）`).join('；')
    const afterGain = Math.min(current + potentialGain, 100)
    return `目前 ${current} 分，缺口 ${gap} 分。${detail}。全數完成後預估可達 ${afterGain} 分。`
  }

  if (notStarted.length > 0) {
    return `你有 ${notStarted.length} 門已購課程尚未開始（預估可提升 ${notStartedGain} 分）。建議立即開始學習，每完成一門即可看到「${dimLabel}」分數提升。`
  }

  return `目前 ${current} 分，距離目標 ${target} 分還差 ${gap} 分。建議探索新課程來補強此技能。`
}
