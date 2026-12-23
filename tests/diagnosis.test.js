import { describe, expect, it } from 'vitest'
import { courses } from '../src/data/courses.js'
import { filterCourses } from '../src/utils/courseSearch.js'
import { getQuiz, isAnswered, matchesKeyword, rankItems } from '../src/utils/diagnosis.js'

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

describe('題組選擇', () => {
  it('css 與實戰有專屬題組，其他關鍵字都有通用題組', () => {
    expect(getQuiz('CSS', search('css')).type).toBe('css')
    expect(getQuiz('實戰模組', search('實戰')).type).toBe('career')
    for (const kw of ['React', 'Python', '品牌', '設計', '產品', 'Docker', '資料']) {
      const list = search(kw)
      const quiz = getQuiz(kw, list)
      expect(quiz.type).toBe('general')
      expect(quiz.steps({}).length).toBeGreaterThanOrEqual(2)
      const { items } = quiz.diagnose(answerAll(quiz), list)
      expect(items).toHaveLength(list.length)
      items.forEach((i) => {
        expect(i.matchPercent).toBeGreaterThanOrEqual(5)
        expect(i.matchPercent).toBeLessThanOrEqual(99)
      })
    }
  })
})

describe('通用診斷', () => {
  const list = search('設計')
  const quiz = getQuiz('設計', list)
  const top = (overrides) => {
    const { items } = quiz.diagnose(answerAll(quiz, overrides), list)
    return courses.find((c) => c.id === rankItems(items)[0].courseId)
  }

  it('推薦會跟著領域與程度改變', () => {
    for (const domain of ['UI/UX 設計', '平面設計 (Graphic Design)']) {
      expect(top({ domain, level: 0 })).toMatchObject({ category: domain, level: '基礎' })
      expect(top({ domain, level: 2 })).toMatchObject({ category: domain, level: '實戰' })
    }
  })

  it('技能選項只來自所選領域', () => {
    const skills = quiz.steps({ domain: '平面設計 (Graphic Design)' }).find((s) => s.id === 'skills')
    expect(skills.options.length).toBeGreaterThan(1)
    expect(skills.options[0].value).toMatch(/^graphicDesign\./)
  })
})

describe('職涯診斷', () => {
  it.each([
    ['frontend', '前端開發 (Front-end)'], ['backend', '後端開發 (Back-end)'], ['uiux', 'UI/UX 設計'],
    ['data', '資料科學 (Data Science)'], ['graphic', '平面設計 (Graphic Design)'], ['product', '產品策略 (Product Strategy)']
  ])('選 %s 時推薦該領域的課', (field, category) => {
    const list = search('實戰')
    const quiz = getQuiz('實戰', list)
    const { items } = quiz.diagnose(answerAll(quiz, { field }), list)
    expect(courses.find((c) => c.id === rankItems(items)[0].courseId).category).toBe(category)
  })
})

describe('css 檢測', () => {
  const list = search('css')
  const quiz = getQuiz('css', list)
  const run = (choose) => quiz.diagnose(Object.fromEntries(quiz.steps({}).map((s, i) => [s.id, choose(i)])), list)

  it('全部答錯推薦基礎課，全部答對推薦較難的課', () => {
    const wrong = run(() => 'x')
    expect(wrong.correct).toBe(0)
    expect(courses.find((c) => c.id === rankItems(wrong.items)[0].courseId).level).toBe('基礎')

    const right = run((i) => wrong.details[i].correctAnswer)
    expect(right.correct).toBe(right.total)
    expect(courses.find((c) => c.id === rankItems(right.items)[0].courseId).level).not.toBe('基礎')
  })
})

it('最推薦不會是已擁有的課；全部擁有時沒有最推薦', () => {
  const items = [{ courseId: 1, matchPercent: 90 }, { courseId: 2, matchPercent: 80 }]
  expect(rankItems(items, [1]).find((i) => i.isTop).courseId).toBe(2)
  expect(rankItems(items, [1, 2]).some((i) => i.isTop)).toBe(false)
})

it('英文關鍵字以單字比對', () => {
  expect(matchesKeyword('build components', 'ui')).toBe(false)
  expect(matchesKeyword('ui/ux 設計', 'ui')).toBe(true)
  expect(matchesKeyword('ci/cd 部署', 'ci/cd')).toBe(true)
})
