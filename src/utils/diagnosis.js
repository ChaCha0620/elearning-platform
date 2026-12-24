/**
 * 學習診斷（純函式）：依搜尋關鍵字決定題組，並把答案轉成「選課條件」。
 * 分數由 fit.js 依條件計算，所以換關鍵字、換頁面，診斷結果都還在。
 *
 * 每份題組都長成 { type, title, steps(answers), diagnose(answers) }，
 * diagnose 回傳 { prefs, known?, selfSkills?, result? }；要新增題組，在這裡加一份即可。
 *   - css：能力檢測，看答對幾題
 *   - career：「實戰」類搜尋的職涯偏好
 *   - general：其他任何關鍵字，選項由搜尋結果本身產生
 */
import { careerExpLevels, careerFields, careerGoals, careerScenarios, careerTechOptions } from '../data/diagnosis/career.js'
import { cssQuestions } from '../data/diagnosis/css.js'
import { domains, getDomain } from '../data/domains.js'
import { coursePathImpact } from '../data/skills.js'
import { skillLabel, userLevels } from './fit.js'

const pick = (options, value) => options.find((o) => o.value === value)

export function getQuiz(keyword, courses) {
  const kw = keyword.toLowerCase().replace(/\s/g, '')
  if (kw.includes('實戰')) return careerQuiz
  if (kw.includes('css')) return cssQuiz
  return createGeneralQuiz(courses)
}

export function isAnswered(step, answers) {
  const value = answers[step.id]
  return step.multiple ? Boolean(value?.length) : value != null
}

/* ───────────── 通用題組 ───────────── */

export const timeOptions = [
  { value: 3, label: '不到 5 小時，想先學完一門短課' },
  { value: 7, label: '5 – 10 小時' },
  { value: 12, label: '10 小時以上，課程長一點也沒關係' }
]

/** 只列出能區分課程的能力：取每門課加分最多的兩項，再依總分取前 6 項 */
export function skillOptions(courses) {
  const totals = new Map()
  for (const course of courses) {
    const main = Object.entries(coursePathImpact[course.id] || {})
      .flatMap(([path, impact]) => Object.entries(impact).map(([key, value]) => ({ id: `${path}.${key}`, value })))
      .sort((a, b) => b.value - a.value)
      .slice(0, 2)
    for (const { id, value } of main) totals.set(id, (totals.get(id) || 0) + value)
  }
  return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([value]) => ({ value, label: skillLabel(value) }))
}

function createGeneralQuiz(courses) {
  const available = domains.filter((d) => courses.some((c) => c.category === d.name))

  return {
    type: 'general',
    title: '課程診斷',
    steps(answers) {
      const skills = skillOptions(courses.filter((c) => !answers.domain || answers.domain === 'any' || c.category === getDomain(answers.domain).name))
      return [
        available.length > 1 && {
          id: 'domain',
          title: '你想往哪個領域發展？',
          subtitle: '先選一個最想了解的，之後隨時可以改',
          resets: ['skills'],
          options: [...available.map((d) => ({ value: d.key, label: d.label })), { value: 'any', label: '都可以，先幫我看看' }]
        },
        { id: 'level', title: '你目前的程度', subtitle: '讓我們了解你的起點', options: userLevels.map((l) => ({ value: l.value, label: l.desc })) },
        skills.length > 1 && {
          id: 'skills',
          title: '最想加強哪些能力？',
          subtitle: '可以複選，課程會依能補上多少來排序',
          multiple: true,
          options: skills
        },
        { id: 'time', title: '每週能投入多少時間？', subtitle: '幫你估算幾週能上完', options: timeOptions }
      ].filter(Boolean)
    },
    diagnose: (answers) => ({
      prefs: {
        domains: answers.domain && answers.domain !== 'any' ? [answers.domain] : available.length === 1 ? [available[0].key] : [],
        level: answers.level, skills: answers.skills || [], interests: [], hours: answers.time, source: 'diagnosis'
      }
    })
  }
}

/* ───────────── 「實戰」職涯題組 ───────────── */

/* 四種經驗對應的程度：新手、懂基礎、有經驗、有經驗 */
const EXPERIENCE_LEVEL = [0, 1, 2, 2]

const careerQuiz = {
  type: 'career',
  title: '課程診斷',
  steps: (answers) => [
    { id: 'field', title: '你想深耕的領域', subtitle: '選擇一個你最感興趣的方向', options: careerFields, resets: ['techs'] },
    { id: 'experience', title: '你目前的程度', subtitle: '讓我們了解你的起點', options: careerExpLevels },
    {
      id: 'techs',
      title: '偏好使用的技術',
      subtitle: '可以複選，選出你感興趣或已熟悉的技術',
      multiple: true,
      options: careerTechOptions[answers.field] || careerTechOptions.frontend
    },
    { id: 'goal', title: '你的學習目標', subtitle: '選擇最符合你現階段需求的方向', options: careerGoals },
    ...careerScenarios
  ],
  diagnose(answers) {
    const field = pick(careerFields, answers.field)
    const hints = [pick(careerGoals, answers.goal), ...careerScenarios.map((q) => pick(q.options, answers[q.id]))]
    return {
      prefs: {
        domains: field.categories.map((name) => getDomain(name).key),
        level: EXPERIENCE_LEVEL[pick(careerExpLevels, answers.experience).weight],
        skills: [],
        interests: careerTechOptions[answers.field].filter((t) => answers.techs.includes(t.value)).map(({ label, keywords }) => ({ label, keywords })),
        hints: [...new Set(hints.flatMap((o) => o.keywords))],
        source: 'diagnosis'
      }
    }
  }
}

/* ───────────── css 能力檢測 ───────────── */

const CSS_SKILLS = ['frontendDev.htmlCss', 'frontendDev.cssAdvanced', 'frontendDev.responsive']

/* 答對題數 → 程度、能力起點，以及可以跳過的課 */
const CSS_GRADES = [
  { max: 2, label: '入門', level: 0, base: [0, 0, 0], known: [] },
  { max: 5, label: '初階', level: 0, base: [25, 0, 0], known: [] },
  { max: Infinity, label: '進階', level: 1, base: [50, 25, 25], known: [1] }
]

const cssQuiz = {
  type: 'css',
  title: 'CSS 能力檢測',
  steps: () => cssQuestions.map((q, i) => ({ id: `css_${i}`, title: q.question, options: q.options, lettered: true })),
  diagnose(answers) {
    const details = cssQuestions.map((q, i) => ({
      question: q.question,
      correctAnswer: q.answer,
      isCorrect: answers[`css_${i}`] === q.answer,
      explanation: q.explanation
    }))
    const correct = details.filter((d) => d.isCorrect).length
    const grade = CSS_GRADES.find((g) => correct <= g.max)
    return {
      prefs: { domains: ['frontendDev'], level: grade.level, skills: CSS_SKILLS, interests: [], source: 'css' },
      known: grade.known,
      selfSkills: Object.fromEntries(CSS_SKILLS.map((id, i) => [id, grade.base[i]])),
      result: { correct, total: details.length, levelLabel: grade.label, details }
    }
  }
}
