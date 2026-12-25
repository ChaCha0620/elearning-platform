/**
 * 學習診斷（純函式）：依搜尋關鍵字決定題組，並把答案轉成「選課條件」。
 * 分數由 fit.js 依條件計算，所以換關鍵字、換頁面，診斷結果都還在。
 *
 * 每份題組都長成 { key, type, icon, title, steps(answers), diagnose(answers) }；key 用來記住答到一半的答案，
 * diagnose 回傳 { prefs, known?, selfSkills?, assume?, result? }；要新增題組，在這裡加一份即可。
 *   - css：能力檢測，看答對幾題
 *   - career：「實戰」類搜尋的職涯偏好
 *   - general：其他任何關鍵字，選項由搜尋結果本身產生；不確定自己的程度時，可以接著做程度測驗
 *   - level：單獨的程度測驗，每個領域各一份
 *
 * 題目帶 no／of 時會顯示「第 1 題（共 8 題）」；result 有 details 時可以看每一題的解析。
 */
import { careerExpLevels, careerFields, careerGoals, careerScenarios, careerTechOptions } from '../data/diagnosis/career.js'
import { cssQuestions } from '../data/diagnosis/css.js'
import { placementBank } from '../data/diagnosis/placement.js'
import { domains, getDomain } from '../data/domains.js'
import { coursePathImpact, pathSkills } from '../data/skills.js'
import { levelOfScore, skillLabel, userLevels } from './fit.js'
import { pick, reviewOf, toStep } from './quizOptions.js'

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

/** 接回答到一半的答案，回到離開時的那一題；途中遇到沒答過、或選項已經不一樣的，就停在那裡 */
export function resumeQuiz(quiz, saved) {
  const answers = {}
  let index = 0
  for (let step; (step = quiz.steps(answers)[index]); index++) {
    const answer = saved?.answers[step.id]
    const values = [answer].flat()
    if (!values.length || !values.every((v) => step.options.some((o) => o.value === v))) break
    answers[step.id] = answer
    if (index === saved.at) break
  }
  return { answers, index }
}

/* ───────────── 程度測驗 ───────────── */

const UNSURE = { value: 'unsure', label: '不確定，先跳過', mark: '?' }

/* 每項能力的 [基礎題, 進階題] */
const questionsOf = (path) => pathSkills[path].dimensions.map(({ key }) => placementBank[path][key].map((question, stage) => {
  const step = toStep(question, `${path}.${key}.${stage}`)
  return { ...step, isTest: true, options: [...step.options, UNSURE] }
}))

/** 先考每項能力的基礎題，答對的再考進階；答錯或不確定的就不往下考 */
function levelSteps(path, answers) {
  const pairs = questionsOf(path)
  const basics = pairs.map(([basic]) => basic)
  const advanced = pairs.filter(([basic]) => answers[basic.id] == null || answers[basic.id] === basic.answer).map(([, next]) => next)
  const settled = basics.every((q) => answers[q.id] != null)
  const list = [...basics, ...advanced]
  return list.map((q, i) => ({ ...q, no: i + 1, of: settled ? `共 ${list.length} 題` : `最多 ${pairs.length * 2} 題` }))
}

/**
 * 批改程度測驗。每項能力：基礎題沒答對 0 分、只對基礎題 25 分、兩題都對 50 分（對應 fit.js 的 selfRatings），
 * 平均分數就是這個領域的程度。
 */
function gradeLevel(path, answers) {
  const right = (q) => answers[q.id] === q.answer
  const skills = pathSkills[path].dimensions.map(({ key, label }, i) => {
    const [basic, advanced] = questionsOf(path)[i]
    return { id: `${path}.${key}`, label, score: !right(basic) ? 0 : right(advanced) ? 50 : 25 }
  })
  const details = levelSteps(path, answers).map((q) => reviewOf(q, answers[q.id]))
  const level = levelOfScore(skills.reduce((s, k) => s + k.score, 0) / skills.length)
  return {
    path, level, skills, details,
    title: `${getDomain(path).label}程度`, levelLabel: userLevels[level].label,
    correct: details.filter((d) => d.isCorrect).length, total: details.length
  }
}
const scoresOf = (skills) => Object.fromEntries(skills.map((k) => [k.id, k.score]))

export function createLevelQuiz(path) {
  const max = pathSkills[path].dimensions.length * 2
  return {
    key: `level-${path}`,
    type: 'level',
    icon: 'clipboard-text-duotone',
    title: `${getDomain(path).label}程度測驗`,
    subtitle: `依你的答案出題，最多 ${max} 題，約 3 分鐘`,
    steps: (answers) => levelSteps(path, answers),
    diagnose(answers) {
      const result = gradeLevel(path, answers)
      return { path, level: result.level, selfSkills: scoresOf(result.skills), result }
    }
  }
}

/* ───────────── 通用題組 ───────────── */

const TEST_ME = 'test'

const timeOptions = [
  { value: 3, label: '不到 5 小時，想先學完一門短課' },
  { value: 7, label: '5 – 10 小時' },
  { value: 12, label: '10 小時以上，課程長一點也沒關係' }
]

/** 只列出能區分課程的能力：取每門課加分最多的兩項，再依總分取前 6 項 */
function skillOptions(courses) {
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
  /* 決定了哪個領域，才有題目可以考 */
  const pathOf = (answers) => (answers.domain && answers.domain !== 'any' ? answers.domain : available.length === 1 ? available[0].key : null)

  return {
    key: 'general',
    type: 'general',
    icon: 'target-duotone',
    title: '課程診斷測驗',
    steps(answers) {
      const path = pathOf(answers)
      const weak = answers.level === TEST_ME && path ? gradeLevel(path, answers).skills.filter((k) => !k.score) : []
      const skills = skillOptions(courses.filter((c) => !answers.domain || answers.domain === 'any' || c.category === getDomain(answers.domain).name))
      return [
        available.length > 1 && {
          id: 'domain',
          title: '你想往哪個領域發展？',
          subtitle: '先選一個最想了解的，之後隨時可以改',
          resets: ['skills', 'level'],
          options: [...available.map((d) => ({ value: d.key, label: d.label, domain: d.key })), { value: 'any', label: '都可以，先幫我看看', icon: 'compass-duotone' }]
        },
        {
          id: 'level',
          title: '你目前的程度',
          subtitle: '讓我們了解你的起點',
          options: [...userLevels.map((l) => ({ value: l.value, label: l.desc, dots: l.value + 1 })), ...(path ? [{ value: TEST_ME, label: '不確定，出題測測看（約 3 分鐘）' }] : [])]
        },
        ...(answers.level === TEST_ME && path ? levelSteps(path, answers) : []),
        skills.length > 1 && {
          id: 'skills',
          title: '最想加強哪些能力？',
          subtitle: weak.length ? `可以複選。剛才測驗還不熟的：${weak.map((k) => k.label).join('、')}` : '可以複選，課程會依能補上多少來排序',
          multiple: true,
          options: skills
        },
        { id: 'time', title: '每週能投入多少時間？', subtitle: '幫你估算幾週能上完', options: timeOptions }
      ].filter(Boolean)
    },
    diagnose(answers) {
      const path = pathOf(answers)
      const result = answers.level === TEST_ME ? gradeLevel(path, answers) : null
      return {
        prefs: {
          domains: path ? [path] : [],
          level: result ? result.level : answers.level, skills: answers.skills || [], interests: [], hours: answers.time, source: 'diagnosis'
        },
        ...(result && { selfSkills: scoresOf(result.skills), result })
      }
    }
  }
}

/* ───────────── 「實戰」職涯題組 ───────────── */

/* 四種經驗對應的程度：新手、懂基礎、有經驗、有經驗 */
const EXPERIENCE_LEVEL = [0, 1, 2, 2]

const careerQuiz = {
  key: 'career',
  type: 'career',
  icon: 'target-duotone',
  title: '課程診斷測驗',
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

const cssSteps = cssQuestions.map((q, i) => ({
  id: `css_${i}`, title: q.question, options: q.options, answer: q.answer, explanation: q.explanation,
  lettered: true, no: i + 1, of: `共 ${cssQuestions.length} 題`
}))

const cssQuiz = {
  key: 'css',
  type: 'css',
  icon: 'clipboard-text-duotone',
  title: 'CSS 能力檢測',
  steps: () => cssSteps,
  diagnose(answers) {
    const details = cssSteps.map((q) => reviewOf(q, answers[q.id]))
    const correct = details.filter((d) => d.isCorrect).length
    const grade = CSS_GRADES.find((g) => correct <= g.max)
    return {
      /* 只考 CSS，不能代表整個前端：之前說過或測過前端程度的，就不覆蓋 */
      assume: true,
      prefs: { domains: ['frontendDev'], level: grade.level, skills: CSS_SKILLS, interests: [], source: 'css' },
      known: grade.known,
      selfSkills: Object.fromEntries(CSS_SKILLS.map((id, i) => [id, grade.base[i]])),
      result: { correct, total: details.length, title: 'CSS 程度', levelLabel: grade.label, details }
    }
  }
}
