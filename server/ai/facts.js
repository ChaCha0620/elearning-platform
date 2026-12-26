/**
 * 交給 AI 的事實：全部由網站的規則算好，AI 只負責說清楚。
 * 檢查文章時也以這份為準（check.js），所以頁面上會用到的數字和名稱都要寫在這裡，寫法也要和頁面一致。
 */
import { careers, quizQuestions } from '../../src/data/careerQuiz.js'
import { getCourse } from '../../src/data/courses.js'
import { getDomain } from '../../src/data/domains.js'
import { rankCareers } from '../../src/utils/careerQuiz.js'
import { describePrefs, fitOf, prereqStatus, userLevels, weeksFor } from '../../src/utils/fit.js'
import { duration, spaced } from '../../src/utils/format.js'
import { getCoursesForGap, getEstimatedGain, getHelpfulCourses, getPathMastery, getTopGaps } from '../../src/utils/skillAnalysis.js'

const lines = (list) => list.filter((line) => typeof line === 'string').join('\n')
const all = (items, none = '沒有') => (items.length ? items.join('；') : none)
const names = (courses) => courses.map((c) => `「${c.title}」`).join('、')
/* 站上的課表每次排 30 分鐘或 1 小時，AI 建議怎麼分配時間時就用這兩種 */
const pace = (hours) => `每週能上課 ${hours} 小時，${Number.isInteger(hours) ? `每次 1 小時是每週 ${hours} 次，` : ''}每次 30 分鐘是每週 ${Math.round(hours * 2)} 次`
const labelOf = (index, value) => quizQuestions[index].options.find((o) => o.value === value).label

/** 斜槓潛力測驗：為什麼是這個方向，以及學習路徑的每一步 */
export function careerFacts({ answers, key, level, hours, courses: ids }) {
  const ranked = rankCareers(answers)
  const career = ranked.find((c) => c.key === key)
  const table = careers.find((c) => c.key === key)
  const [field, , , skills, direction, , , side] = answers
  const unrelated = [
    !table.field[field] && `背景「${labelOf(0, field)}」`,
    ...skills.filter((s) => !table.skills[s]).map((s) => `擅長「${labelOf(3, s)}」`),
    !table.direction[direction] && `最想投入「${labelOf(4, direction)}」`,
    !table.side[side] && `空閒時會想「${labelOf(7, side)}」`
  ].filter(Boolean)
  const { label } = getDomain(key)
  const courses = ids.map(getCourse)
  const total = courses.reduce((s, c) => s + c.hours, 0)

  return lines([
    `選的方向：${career.title}（${label}），適配度 ${career.match}%，在 6 個方向裡排第 ${ranked.indexOf(career) + 1}。${career.desc}`,
    `其他方向的適配度：${ranked.filter((c) => c !== career).map((c) => `${c.title} ${c.match}%`).join('、')}`,
    `測驗的結論：「${career.personality.title}」。${career.personality.subtitle}`,
    '',
    '8 題的答案：',
    ...quizQuestions.map((q, i) => `${i + 1}. ${q.title} 答：${[answers[i]].flat().map((v) => `「${labelOf(i, v)}」`).join('、')}`),
    `替這個方向加分的答案，由多到少：${all(career.reasons)}`,
    `和這個方向關聯不大的答案：${all(unrelated)}`,
    `能力指標，滿分 100 分：${career.scores.map((s) => `${s.label} ${s.value} 分`).join('、')}`,
    '',
    `讀者在${spaced(label)}的程度：${userLevels[level].label}，${userLevels[level].desc}`,
    `讀者${pace(hours)}`,
    courses.length
      ? `學習路徑共 ${courses.length} 門課、${total} 小時，約 ${weeksFor(total, hours)} 週，照學習順序：`
      : '學習路徑：適合這個程度的課都已經擁有了，steps 留空',
    ...courses.map((c) => `- （id ${c.id}）「${c.title}」：${c.level}，${c.hours} 小時，約 ${weeksFor(c.hours, hours)} 週。`
      + `學完能：${c.outcomes.join('；')}。作品：${c.work}。適合：${c.suits.join('；')}。開始前要會：${c.ready}。先修課：${c.requires.length ? names(c.requires.map(getCourse)) : '不需要'}`)
  ])
}

const PREREQ = { owned: '已經擁有', known: '已經會了', assumed: '照程度推測會了', missing: '還沒學過' }

/** 某一門課的適配度是怎麼來的；沒有選課條件、算不出分數時是 null */
export function courseFacts({ id, user }) {
  const course = getCourse(id)
  const fit = fitOf(course, user)
  if (!fit) return null
  const { key: path, label } = getDomain(course.category)

  return lines([
    `課程「${course.title}」：${label}的${course.level}課，${course.hours} 小時、${course.lessonCount} 章，每章約 ${course.lessonMinutes} 分鐘，實作占 ${course.practice}%。${course.description}`,
    `會碰到：${course.covers}`,
    `學完能：${course.outcomes.join('；')}`,
    `作品：${course.work}`,
    `適合：${course.suits.join('；')}`,
    `不適合：${all(course.notFor.map(({ who, instead }) => `${who}（更適合的是「${getCourse(instead).title}」）`))}`,
    `開始前要會：${course.ready}`,
    `要準備：${course.tools}`,
    '第 1 章可以免費試看',
    `先修課：${all(prereqStatus(course, user).map((p) => `「${p.course.title}」${PREREQ[p.status]}`), '不需要')}`,
    '',
    `讀者的選課條件：${describePrefs(user.prefs).join('、')}`,
    user.prefs.hours && `讀者${pace(user.prefs.hours)}`,
    `適配度 ${fit.percent}%，結論是「${fit.verdict.label}」。依據：`,
    ...fit.criteria.map((c) => `- ${c.label}（${c.ok ? '符合' : '要留意'}）：${c.text}`),
    `讀者在${spaced(label)}的能力：${user.dimensionsOf(path).map((d) => `「${d.label}」目前 ${d.current} 分、目標 ${d.target} 分`).join('；')}`,
    `讀者手上的課：${all(user.enrolled.map((c) => `「${c.title}」完成 ${c.progress}%`))}`,
    `讀者說已經會的課：${user.known.length ? names(user.known.map(getCourse)) : '沒有'}`
  ])
}

/** 一個領域裡差距最大的能力，以及怎麼補；全部達標時是 null */
export function gapFacts({ path, hours, user }) {
  const dimensions = user.dimensionsOf(path)
  const gaps = getTopGaps(dimensions)
  if (!gaps.length) return null
  const { enrolled } = user
  const helpful = (g) => getHelpfulCourses(path, g.key, enrolled).map((c) =>
    `「${c.title}」完成 ${c.progress}%，還剩 ${duration(c.hoursLeft)}、約 ${weeksFor(c.hoursLeft, hours)} 週，上完約 +${getEstimatedGain(c, path, g.key, g.base)} 分`)
  const reached = dimensions.filter((d) => !d.gap).length
  const [done, waiting] = ['completed', 'not-started'].map((status) => enrolled.filter((c) => c.status === status))
  const owned = (list) => (list.length ? `${list.length} 門，${names(list)}` : '沒有')

  return lines([
    `領域：${getDomain(path).label}。整體掌握度 ${getPathMastery(dimensions)}%，${dimensions.length} 項能力裡${reached ? `有 ${reached} 項達標` : '還沒有任何一項達標'}`,
    `讀者${pace(hours)}`,
    '',
    '差距最大的能力：',
    ...gaps.map((g) => `（key ${g.key}）「${g.label}」：目前 ${g.current} 分，目標 ${g.target} 分，還差 ${g.gap} 分。正在上、能補這一項的課：${all(helpful(g))}`),
    '',
    '還沒擁有、最能補強的課，由最適合的開始：',
    ...getCoursesForGap(path, { enrolled, user }).map(({ course, gains, fit }) => `- 「${course.title}」：${course.level}，${course.hours} 小時，約 ${weeksFor(course.hours, hours)} 週。`
      + `${gains.slice(0, 3).map((g) => `「${g.label}」約 +${g.gain} 分`).join('、')}${fit.missing.length ? `。先修還缺${names(fit.missing)}` : ''}`),
    `已經上完的課：${owned(done)}`,
    `已經擁有、還沒開始的課：${owned(waiting)}`
  ])
}

/** gaps 的順序，用來確認 AI 沒有漏掉或多寫 */
export const gapKeys = ({ path, user }) => getTopGaps(user.dimensionsOf(path)).map((g) => g.key)
