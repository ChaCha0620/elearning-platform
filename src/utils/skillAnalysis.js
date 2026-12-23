/** 能力分數、缺口與建議的計算（純函式）；enrolled 為 learning store 的 enrolledCourses */
import { getCourse } from '../data/courses.js'
import { coursePathImpact, pathSkills, pathTargets } from '../data/skills.js'
import { skillRecommendations } from '../data/skillRecommendations.js'

const impactOf = (courseId, path) => coursePathImpact[courseId]?.[path] || {}

export function getSkillLevel(score) {
  if (score >= 90) return { label: '大師', bg: 'bg-amber-50 text-amber-600' }
  if (score >= 70) return { label: '精通', bg: 'bg-emerald-50 text-emerald-600' }
  if (score >= 45) return { label: '熟練', bg: 'bg-blue-50 text-blue-600' }
  if (score >= 20) return { label: '初學', bg: 'bg-purple-50 text-purple-600' }
  return { label: '入門', bg: 'bg-slate-100 text-slate-500' }
}

/** 路徑下各技能的目前分數（按課程完成度加權，封頂 100）、目標與缺口 */
export function getPathDimensions(path, enrolled) {
  return pathSkills[path].dimensions.map(({ key, label }) => {
    const sum = enrolled.reduce((s, c) => s + ((impactOf(c.id, path)[key] || 0) * c.progress) / 100, 0)
    const current = Math.min(Math.round(sum), 100)
    const target = pathTargets[path][key]
    return {
      key,
      label,
      current,
      target,
      gap: Math.max(target - current, 0),
      pct: target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0,
      level: getSkillLevel(current)
    }
  })
}

export function getPathMastery(dimensions) {
  if (!dimensions.length) return 0
  return Math.round(dimensions.reduce((s, d) => s + d.current, 0) / dimensions.length)
}

/** 缺口最大的前 3 項 */
export function getTopGaps(dimensions) {
  return dimensions.filter((d) => d.gap > 0).sort((a, b) => b.gap - a.gap).slice(0, 3)
}

const remainHours = (c) => Math.round((c.totalHours - c.doneHours) * 10) / 10

/** 完成剩餘進度後，該技能預估還會增加的分數 */
export function getEstimatedGain(course, path, skillKey) {
  return Math.round(((impactOf(course.id, path)[skillKey] || 0) * (100 - course.progress)) / 100)
}

/** 與路徑相關的進行中課程，附上主要強化的技能 */
export function getPathInProgress(path, enrolled) {
  return enrolled
    .filter((c) => c.status === 'in-progress' && Object.values(impactOf(c.id, path)).some((v) => v > 0))
    .map((c) => {
      const [topKey] = Object.entries(impactOf(c.id, path)).sort((a, b) => b[1] - a[1])[0]
      return {
        ...c,
        remainHours: remainHours(c),
        topSkillLabel: pathSkills[path].dimensions.find((d) => d.key === topKey)?.label ?? topKey
      }
    })
}

/** 對某項技能有明顯幫助的進行中課程（最多 2 門） */
export function getHelpfulCourses(path, skillKey, enrolled) {
  return enrolled.filter((c) => c.status === 'in-progress' && (impactOf(c.id, path)[skillKey] || 0) >= 5).slice(0, 2)
}

/** 尚未購買的推薦課程：已完成兩門以上基礎課時優先推薦進階與實戰 */
export function getPathRecommendations(path, enrolled) {
  const owned = new Set(enrolled.map((c) => c.id))
  const available = (skillRecommendations[path] || [])
    .filter(({ id }) => !owned.has(id))
    .map(({ id, reason }) => {
      const { title, level, price, image } = getCourse(id)
      return { id, title, level, price, thumb: image, reason }
    })
  const basicsDone = enrolled.filter(
    (c) => c.status === 'completed' && c.level === '基礎' && Object.values(impactOf(c.id, path)).some((v) => v >= 5)
  ).length
  const basics = available.filter((c) => c.level === '基礎')
  const advanced = available.filter((c) => c.level !== '基礎')
  if (basicsDone >= 2 && advanced.length) return advanced
  return [...basics, ...advanced]
}

/** 依學習狀態產生的缺口補強建議 */
export function getGapAdvice(path, dimension, enrolled) {
  const { key: subSkillKey, label: dimLabel, current, target, gap } = dimension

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
    const impactVal = coursePathImpact[c.id]?.[path]?.[subSkillKey] || 0
    const remainWeight = (100 - c.progress) / 100
    const gain = Math.round(impactVal * remainWeight)
    if (gain > 0) {
      potentialGain += gain
      gainDetails.push({ title: c.title, gain, remainHours: Math.round((c.totalHours - c.doneHours) * 10) / 10 })
    }
  })

  /* 計算未開始課程可帶來的提升 */
  let notStartedGain = 0
  notStarted.forEach((c) => {
    const impactVal = coursePathImpact[c.id]?.[path]?.[subSkillKey] || 0
    notStartedGain += impactVal
  })

  if (related.length === 0) {
    return `你目前尚未購買與「${dimLabel}」直接相關的課程，缺口為 ${gap} 分。建議從基礎課程入手，預計可補足 15–25 分的基礎能力。`
  }

  if (inProgress.length > 0 && completedBasics.length === 0) {
    const detail = gainDetails.map((d) => `「${d.title}」完成後預估 +${d.gain} 分（剩餘 ${d.remainHours} hr）`).join('；')
    return `目前缺口 ${gap} 分。${detail}。建議先完成進行中的課程，打好根基再進入進階內容。`
  }

  if (completedBasics.length > 0 && completedAdvanced.length === 0) {
    if (inProgress.length > 0) {
      const detail = gainDetails.map((d) => `「${d.title}」→ 預估 +${d.gain} 分（剩 ${d.remainHours} hr）`).join('；')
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
    const detail = gainDetails.map((d) => `「${d.title}」→ +${d.gain} 分（剩 ${d.remainHours} hr）`).join('；')
    const afterGain = Math.min(current + potentialGain, 100)
    return `目前 ${current} 分，缺口 ${gap} 分。${detail}。全數完成後預估可達 ${afterGain} 分。`
  }

  if (notStarted.length > 0) {
    return `你有 ${notStarted.length} 門已購課程尚未開始（預估可提升 ${notStartedGain} 分）。建議立即開始學習，每完成一門即可看到「${dimLabel}」分數提升。`
  }

  return `目前 ${current} 分，距離目標 ${target} 分還差 ${gap} 分。建議探索新課程來補強此技能。`
}
