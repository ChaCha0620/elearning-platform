import { describe, expect, it } from 'vitest'
import { courses, getCourse } from '../src/data/courses.js'
import { domains } from '../src/data/domains.js'
import { filterCourses } from '../src/utils/courseSearch.js'
import { getQuiz, isAnswered } from '../src/utils/diagnosis.js'
import { hasPrefs, rankByFit } from '../src/utils/fit.js'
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
  const run = (choose) => quiz.diagnose(Object.fromEntries(quiz.steps({}).map((s, i) => [s.id, choose(i)])))

  it('全部答錯推薦基礎課；全部答對可以跳過基礎，直接看進階', () => {
    const wrong = run(() => 'x')
    expect(wrong.result.correct).toBe(0)
    expect(bestFor(wrong)).toMatchObject({ id: 1, level: '基礎' })

    const right = run((i) => wrong.result.details[i].correctAnswer)
    expect(right.result.correct).toBe(right.result.total)
    expect(right.known).toContain(1)
    expect(bestFor(right)).toMatchObject({ category: getCourse(1).category, level: '進階' })
  })
})
