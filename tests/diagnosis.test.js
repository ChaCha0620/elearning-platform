import { describe, expect, it } from 'vitest'
import { courses, getCourse } from '../src/data/courses.js'
import { placementBank } from '../src/data/diagnosis/placement.js'
import { domains } from '../src/data/domains.js'
import { filterCourses } from '../src/utils/courseSearch.js'
import { pathSkills } from '../src/data/skills.js'
import { createLevelQuiz, getQuiz, isAnswered, resumeQuiz } from '../src/utils/diagnosis.js'
import { hasPrefs, rankByFit } from '../src/utils/fit.js'
import { shuffleOptions } from '../src/utils/quizOptions.js'
import { getPathDimensions } from '../src/utils/skillAnalysis.js'

const search = (keyword) => filterCourses(courses, { keyword })

/* 逐題作答：overrides 指定答案，其餘選第一個選項 */
function answerAll(quiz, overrides = {}) {
  const answers = {}
  for (let i = 0; i < quiz.steps(answers).length; i++) {
    const step = quiz.steps(answers)[i]
    const value = overrides[step.id] ?? step.options[0].value
    answers[step.id] = step.multiple && !Array.isArray(value) ? [value] : value
    expect(isAnswered(step, answers)).toBe(true)
  }
  return answers
}

/* 套用診斷結果後，全站最適合的課 */
function bestFor({ prefs, known = [], selfSkills = {} }, list = courses) {
  const user = { prefs, known, selfSkills, ownedIds: [] }
  user.dimensionsOf = (path) => getPathDimensions(path, [], user)
  return rankByFit(list, user).items[0].course
}

it('每個關鍵字都有題組，答完一定得到可用的選課條件', () => {
  expect(getQuiz('CSS', search('css')).type).toBe('css')
  expect(getQuiz('實戰模組', search('實戰')).type).toBe('career')
  for (const kw of ['', 'React', 'Python', '品牌', '設計', '產品', 'Docker', '資料']) {
    const quiz = getQuiz(kw, search(kw))
    expect(quiz.type).toBe('general')
    expect(quiz.steps({}).length).toBeGreaterThanOrEqual(2)
    expect(hasPrefs(quiz.diagnose(answerAll(quiz)).prefs)).toBe(true)
  }
})

describe('通用診斷', () => {
  const quiz = getQuiz('', courses)

  it.each(domains.map((d) => [d.label, d]))('%s：推薦跟著領域與程度改變', (_, d) => {
    const best = (level) => bestFor(quiz.diagnose(answerAll(quiz, { domain: d.key, level })))
    expect(best(0)).toMatchObject({ category: d.name, level: '基礎' })
    expect(best(2).category).toBe(d.name)
    expect(best(2).level).not.toBe('基礎')
  })

  it('能力選項只來自所選領域', () => {
    const skills = quiz.steps({ domain: 'graphicDesign' }).find((s) => s.id === 'skills')
    expect(skills.options.length).toBeGreaterThan(1)
    skills.options.forEach((o) => expect(o.label).toBeTruthy())
    expect(skills.options[0].value).toMatch(/^graphicDesign\./)
  })
})

describe('答到一半離開', () => {
  const quiz = getQuiz('', courses)
  const [first, second] = quiz.steps({ domain: 'frontendDev' })

  it('沒有紀錄就從頭開始', () => {
    expect(resumeQuiz(quiz, null)).toEqual({ answers: {}, index: 0 })
  })

  it('回到離開的那一題，答過的都還在', () => {
    const answers = { [first.id]: 'frontendDev', [second.id]: second.options[0].value }
    expect(resumeQuiz(quiz, { answers, at: 2 })).toEqual({ answers, index: 2 })
    /* 選了還沒按下一題：停在那一題，選的還在 */
    expect(resumeQuiz(quiz, { answers, at: 1 })).toEqual({ answers, index: 1 })
  })

  it('題目改過、答案已經不在選項裡，就從那一題重新作答', () => {
    expect(resumeQuiz(quiz, { answers: { [first.id]: '已經拿掉的選項', [second.id]: second.options[0].value }, at: 2 })).toEqual({ answers: {}, index: 0 })
  })
})

describe('職涯診斷', () => {
  it.each([
    ['frontend', '前端開發'], ['backend', '後端開發'], ['uiux', 'UI/UX 設計'],
    ['data', '資料科學'], ['graphic', '平面設計'], ['product', '產品策略']
  ])('選 %s 時推薦該領域的課', (field, label) => {
    const quiz = getQuiz('實戰', [])
    for (const experience of ['beginner', 'junior']) {
      const outcome = quiz.diagnose(answerAll(quiz, { field, experience }))
      expect(bestFor(outcome).categoryLabel).toBe(label)
      expect(bestFor(outcome).level).toBe(experience === 'beginner' ? '基礎' : '實戰')
    }
  })

  it('選了技術就優先推薦用得到的課', () => {
    const quiz = getQuiz('實戰', [])
    const best = (techs) => bestFor(quiz.diagnose(answerAll(quiz, { field: 'frontend', experience: 'junior', techs })), courses.filter((c) => c.level === '實戰'))
    expect(best(['vue']).framework).toBe('Vue')
    expect(best(['react']).framework).toBe('React')
  })
})

describe('css 檢測', () => {
  const quiz = getQuiz('css', search('css'))
  const run = (choose) => quiz.diagnose(Object.fromEntries(quiz.steps({}).map((s) => [s.id, choose(s)])))

  it('全部答錯推薦基礎課；全部答對可以跳過基礎，直接看進階', () => {
    const wrong = run(() => 'x')
    expect(wrong.result.correct).toBe(0)
    expect(bestFor(wrong)).toMatchObject({ id: 1, level: '基礎' })

    const right = run((s) => s.answer)
    expect(right.result.correct).toBe(right.result.total)
    expect(right.known).toContain(1)
    expect(bestFor(right)).toMatchObject({ category: getCourse(1).category, level: '進階' })
  })
})

describe('程度測驗', () => {
  /* 逐題作答；choose(題目) 回傳答案，題數會隨答對與否改變 */
  function take(quiz, choose, answers = {}) {
    const asked = []
    for (let i = 0; i < quiz.steps(answers).length; i++) {
      const step = quiz.steps(answers)[i]
      asked.push(step)
      answers[step.id] ??= choose(step, i)
    }
    return { asked, answers, outcome: quiz.diagnose(answers) }
  }
  const isBasic = (q) => q.id.endsWith('.0')

  it('每項能力都有基礎與進階各一題，選項不重複，也不能靠「選最長的」猜對', () => {
    let longest = 0
    let total = 0
    for (const [path, { dimensions }] of Object.entries(pathSkills)) {
      expect(Object.keys(placementBank[path])).toEqual(dimensions.map((d) => d.key))
      for (const list of Object.values(placementBank[path])) {
        expect(list).toHaveLength(2)
        for (const [title, options, explanation] of list) {
          expect(title.length).toBeGreaterThan(5)
          expect(new Set(options).size).toBe(4)
          expect(explanation).toMatch(/。$/)
          total++
          if (options.slice(1).every((o) => o.length < options[0].length)) longest++
        }
      }
    }
    expect(longest / total).toBeLessThan(0.3)
  })

  it('選項打散後正解仍然正確，每次順序都一樣', () => {
    const options = ['正解', '甲', '乙', '丙']
    const places = new Set()
    for (let i = 0; i < 40; i++) {
      const mixed = shuffleOptions(options, `題${i}`)
      expect(mixed.options[mixed.answer]).toBe('正解')
      expect([...mixed.options].sort()).toEqual([...options].sort())
      expect(shuffleOptions(options, `題${i}`)).toEqual(mixed)
      places.add(mixed.answer)
    }
    expect(places.size).toBe(4)
  })

  it.each(domains.map((d) => [d.label, d.key]))('%s：全對是有經驗，只會基礎是懂基礎，都不會是新手', (_, path) => {
    const quiz = createLevelQuiz(path)
    const count = pathSkills[path].dimensions.length

    const expert = take(quiz, (q) => q.answer)
    expect(expert.asked).toHaveLength(count * 2)
    expect(expert.outcome).toMatchObject({ path, level: 2, result: { correct: count * 2, total: count * 2 } })
    expect(Object.values(expert.outcome.selfSkills)).toEqual(Array(count).fill(50))

    const some = take(quiz, (q) => (isBasic(q) ? q.answer : 'unsure'))
    expect(some.asked).toHaveLength(count * 2)
    expect(some.outcome).toMatchObject({ level: 1, result: { correct: count } })

    /* 基礎題都不會，就不再考進階 */
    const none = take(quiz, () => 'unsure')
    expect(none.asked).toHaveLength(count)
    expect(none.outcome).toMatchObject({ level: 0, result: { correct: 0, total: count } })
    expect(none.outcome.result.details[0]).toMatchObject({ yours: '不確定，先跳過', isCorrect: false })
  })

  it('只有基礎題答對的能力才會再考進階', () => {
    const { asked, outcome } = take(createLevelQuiz('frontendDev'), (q) => (q.id.includes('htmlCss') ? q.answer : 'unsure'))
    expect(asked.filter((q) => !isBasic(q)).map((q) => q.id)).toEqual(['frontendDev.htmlCss.1'])
    expect(outcome.selfSkills).toMatchObject({ 'frontendDev.htmlCss': 50, 'frontendDev.javascript': 0 })
    expect(asked[0]).toMatchObject({ no: 1, of: '最多 12 題' })
    expect(asked.at(-1)).toMatchObject({ no: 7, of: '共 7 題' })
  })

  it('推薦跟著每一項能力走：會 HTML/CSS 但不會 JavaScript 的人，先補 JavaScript 基礎', () => {
    const { outcome } = take(createLevelQuiz('frontendDev'), (q) => (/htmlCss|cssAdvanced|responsive/.test(q.id) ? q.answer : 'unsure'))
    const best = bestFor({ prefs: { domains: ['frontendDev'], levels: { frontendDev: outcome.level } }, selfSkills: outcome.selfSkills })
    expect(best).toMatchObject({ id: 2, level: '基礎' })
  })

  it('通用診斷可以在「目前的程度」接著測；還沒決定領域時沒有題目可考', () => {
    const quiz = getQuiz('', courses)
    const levelStep = (answers) => quiz.steps(answers).find((s) => s.id === 'level')
    expect(levelStep({ domain: 'any' }).options.map((o) => o.value)).toEqual([0, 1, 2])
    expect(levelStep({ domain: 'dataScience' }).options.at(-1).value).toBe('test')

    const { outcome } = take(quiz, (q) => q.answer ?? (q.id === 'level' ? 'test' : q.multiple ? [q.options[0].value] : q.options[0].value), { domain: 'dataScience' })
    expect(outcome.prefs).toMatchObject({ domains: ['dataScience'], level: 2 })
    expect(outcome.result).toMatchObject({ correct: 10, total: 10, levelLabel: '有經驗' })
    expect(outcome.selfSkills['dataScience.python']).toBe(50)
  })
})
