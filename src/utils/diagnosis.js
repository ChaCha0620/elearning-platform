/**
 * 學習診斷（純函式）：依搜尋關鍵字決定題組，並替搜尋結果中的課程計算符合度。
 *
 * 每份題組都長成 { type, title, steps(answers), diagnose(answers, courses) }，
 * 畫面只負責逐題顯示；要新增題組，在這裡加一份即可。
 *   - css：能力檢測，看答對幾題
 *   - career：「實戰」類搜尋的職涯偏好
 *   - general：其他任何關鍵字，選項由搜尋結果本身產生
 */
import { careerExpLevels, careerFields, careerGoals, careerScenarios, careerTechOptions } from '../data/diagnosis/career.js'
import { cssQuestions } from '../data/diagnosis/css.js'
import { coursePathImpact, pathSkills } from '../data/skills.js'

const STAGES = ['基礎', '進階', '實戰']
const clamp = (n) => Math.min(99, Math.max(5, Math.round(n)))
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

/** 依符合度排序，並把第一門還沒擁有的課程標為最推薦 */
export function rankItems(items, ownedIds = []) {
  const sorted = [...items].sort((a, b) => b.matchPercent - a.matchPercent)
  const top = sorted.find((i) => !ownedIds.includes(i.courseId))
  return sorted.map((i) => ({ ...i, isTop: i === top }))
}

function courseText(course) {
  return [course.title, course.description, course.category, course.framework, course.level, ...(course.tags || [])]
    .filter(Boolean).join(' ').toLowerCase()
}

/** 英文以完整單字比對，避免 ui 命中 build、ts 命中 components；中文直接比對 */
export function matchesKeyword(text, keyword) {
  const kw = keyword.toLowerCase()
  if (!/^[\x20-\x7e]+$/.test(kw)) return text.includes(kw)
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(text)
}

/* ───────────── 通用題組 ───────────── */

const generalLevels = [
  { value: 0, label: '完全新手，想從頭學起', icon: '🌱' },
  { value: 1, label: '懂基礎，想學得更深', icon: '📖' },
  { value: 2, label: '有經驗，想直接做專案', icon: '🚀' }
]

const timeOptions = [
  { value: 6, label: '不到 5 小時，想先學完一門短課', icon: '🕐' },
  { value: 8, label: '5 – 10 小時', icon: '🕑' },
  { value: 99, label: '10 小時以上，課程長一點也沒關係', icon: '🔥' }
]

/** 課程會強化的技能：[{ key: 'frontendDev.framework', label, value }]，由高到低 */
function courseSkills(course) {
  return Object.entries(coursePathImpact[course.id] || {})
    .flatMap(([path, impact]) =>
      Object.entries(impact).map(([key, value]) => ({
        key: `${path}.${key}`,
        label: pathSkills[path].dimensions.find((d) => d.key === key)?.label,
        value
      }))
    )
    .filter((s) => s.label && s.value > 0)
    .sort((a, b) => b.value - a.value)
}

/** 只列出能區分課程的技能：取每門課最主要的兩項，再依總分取前 6 項 */
function skillOptions(courses) {
  const totals = new Map()
  for (const course of courses) {
    for (const { key, label, value } of courseSkills(course).slice(0, 2)) {
      const entry = totals.get(key) || { value: key, label, total: 0 }
      entry.total += value
      totals.set(key, entry)
    }
  }
  return [...totals.values()].sort((a, b) => b.total - a.total).slice(0, 6)
}

function createGeneralQuiz(courses) {
  const domains = [...new Set(courses.map((c) => c.category))]

  function steps(answers) {
    const inDomain = courses.filter((c) => !answers.domain || answers.domain === 'any' || c.category === answers.domain)
    const skills = skillOptions(inDomain)
    return [
      domains.length > 1 && {
        id: 'domain',
        title: '你想往哪個領域發展？',
        subtitle: '這次的搜尋結果橫跨多個領域',
        resets: ['skills'],
        options: [
          ...domains.map((d) => ({ value: d, label: courses.find((c) => c.category === d).categoryLabel })),
          { value: 'any', label: '都可以，先幫我看看' }
        ]
      },
      { id: 'level', title: '你目前的程度', subtitle: '讓我們了解你的起點', options: generalLevels },
      skills.length > 1 && {
        id: 'skills',
        title: '最想加強哪些能力？',
        subtitle: '可以複選；選項來自搜尋結果中的課程',
        multiple: true,
        options: skills
      },
      { id: 'time', title: '每週能投入多少時間？', subtitle: '幫你找長度適合的課程', options: timeOptions }
    ].filter(Boolean)
  }

  function score(course, answers) {
    const criteria = []
    const reasons = []

    if (answers.domain && answers.domain !== 'any') {
      const hit = course.category === answers.domain
      criteria.push([25, hit ? 1 : 0])
      if (hit) reasons.push(`屬於${course.categoryLabel}`)
    }

    const distance = Math.abs(STAGES.indexOf(course.level) - answers.level)
    criteria.push([35, [1, 0.45, 0][distance]])
    if (distance === 0) reasons.push(`${course.level}程度適合你`)

    if (answers.skills?.length) {
      /* 該課程對選定技能的加分，相對於它最強的那項技能 */
      const all = courseSkills(course)
      const hits = all.filter((s) => answers.skills.includes(s.key))
      const strongest = all[0]?.value || 1
      const depth = hits.length ? hits[0].value / strongest : 0
      const coverage = hits.length / answers.skills.length
      criteria.push([40, depth * 0.7 + coverage * 0.3])
      if (depth >= 0.5) reasons.push(`強化「${hits[0].label}」`)
    }

    const fits = course.hours <= answers.time
    criteria.push([15, fits ? 1 : Math.max(0, 1 - (course.hours - answers.time) / 5)])
    if (fits && answers.time < 99) reasons.push(`${course.hours} 小時，符合你的時間`)

    const weight = criteria.reduce((s, [w]) => s + w, 0)
    const total = criteria.reduce((s, [w, fit]) => s + w * fit, 0)
    return { courseId: course.id, matchPercent: clamp((total / weight) * 100), reasons }
  }

  return {
    type: 'general',
    title: '🧭 課程診斷',
    steps,
    diagnose: (answers, list) => ({ items: list.map((c) => score(c, answers)) })
  }
}

/* ───────────── 「實戰」職涯題組 ───────────── */

const careerQuiz = {
  type: 'career',
  title: '🎯 課程診斷測驗',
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
  diagnose(answers, courses) {
    const field = pick(careerFields, answers.field)
    const techs = careerTechOptions[answers.field].filter((t) => answers.techs.includes(t.value))
    const goal = pick(careerGoals, answers.goal)
    const experience = pick(careerExpLevels, answers.experience).weight
    const scenarios = careerScenarios.map((q) => pick(q.options, answers[q.id]))
    const keywords = [...new Set([field, ...techs, goal, ...scenarios].flatMap((o) => o.keywords.map((k) => k.toLowerCase())))]

    const scored = courses.map((course) => {
      const text = courseText(course)
      const hits = (list) => list.some((k) => matchesKeyword(text, k))
      const reasons = []
      let score = keywords.filter((k) => matchesKeyword(text, k)).length * 3

      /* 領域是最主要的條件，權重要高於零星的關鍵字命中 */
      if (field.categories.includes(course.category)) {
        score += 20
        reasons.push(`符合${field.label}方向`)
      }
      const tech = techs.find((t) => hits(t.keywords))
      if (tech) reasons.push(`用到「${tech.label}」`)

      const levelScore = experience <= 1
        ? { 基礎: 5, 進階: -2, 實戰: 0 }
        : experience === 2
          ? { 基礎: 0, 進階: 3, 實戰: 5 }
          : { 基礎: -3, 進階: 4, 實戰: 6 }
      score += levelScore[course.level]
      if (levelScore[course.level] >= 5) reasons.push(`${course.level}程度適合你`)

      if (course.level === '實戰') score += 3
      if (course.framework && keywords.some((k) => matchesKeyword(course.framework.toLowerCase(), k))) score += 4
      for (const tag of course.tags || []) {
        if (keywords.some((k) => matchesKeyword(tag.toLowerCase(), k))) score += 2
      }
      return { courseId: course.id, score: Math.max(score, 0), reasons }
    })

    /* 相對於最高分，平方後拉開差距 */
    const max = Math.max(...scored.map((s) => s.score), 1)
    return {
      items: scored.map(({ courseId, score, reasons }) => ({
        courseId, reasons, matchPercent: clamp(5 + (score / max) ** 2 * 94)
      }))
    }
  }
}

/* ───────────── css 能力檢測 ───────────── */

const CSS_WORDS = ['css', '切版', '佈局', 'tailwind', 'bootstrap', '動畫', '響應式']

const CSS_GRADES = [
  { max: 2, label: '入門', color: 'text-[#E67E22]', target: ['基礎'] },
  { max: 5, label: '初階', color: 'text-[#3672B5]', target: ['進階'] },
  { max: Infinity, label: '進階', color: 'text-[#1A5C3A]', target: ['進階', '實戰'] }
]

const cssQuiz = {
  type: 'css',
  title: '📝 CSS 能力檢測',
  steps: () => cssQuestions.map((q, i) => ({ id: `css_${i}`, title: q.question, options: q.options, lettered: true })),
  diagnose(answers, courses) {
    const details = cssQuestions.map((q, i) => ({
      question: q.question,
      correctAnswer: q.answer,
      isCorrect: answers[`css_${i}`] === q.answer,
      explanation: q.explanation
    }))
    const correct = details.filter((d) => d.isCorrect).length
    const grade = CSS_GRADES.find((g) => correct <= g.max)

    const items = courses.map((course) => {
      const text = courseText(course)
      const isCss = CSS_WORDS.some((w) => text.includes(w))
      const distance = Math.min(...grade.target.map((t) => Math.abs(STAGES.indexOf(t) - STAGES.indexOf(course.level))))
      const direct = matchesKeyword(course.title.toLowerCase(), 'css') ? 5 : 0
      const reasons = []
      if (distance === 0) reasons.push(`${course.level}程度適合你`)
      if (isCss) reasons.push('直接練習 CSS')
      return {
        courseId: course.id,
        reasons,
        matchPercent: clamp((isCss ? [92, 50, 20] : [50, 25, 8])[distance] + direct)
      }
    })
    return { correct, total: details.length, levelLabel: grade.label, levelColor: grade.color, details, items }
  }
}
