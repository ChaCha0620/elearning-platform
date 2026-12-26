// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, effectScope, nextTick, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { courseFacts, gapFacts } from '../server/ai/facts.js'
import { inputs } from '../server/ai/input.js'
import { useAiText } from '../src/composables/useAiText.js'
import { useFit } from '../src/composables/useFit.js'
import { quizQuestions } from '../src/data/careerQuiz.js'
import { courses } from '../src/data/courses.js'
import { getLessons } from '../src/data/curriculum.js'
import { careerGoals, careerTechOptions } from '../src/data/diagnosis/career.js'
import { domains } from '../src/data/domains.js'
import { useLearningStore } from '../src/stores/learning.js'
import { useProfileStore } from '../src/stores/profile.js'
import { careerPayload, userPayload } from '../src/utils/aiPayload.js'
import { duration } from '../src/utils/format.js'
import { getTopGaps } from '../src/utils/skillAnalysis.js'

vi.mock('../src/utils/features.js', () => ({ features: { accounts: true, mail: true, ai: true } }))

/* 送出去的內容會經過 JSON，後端再檢查一次 */
const received = (kind, body) => inputs[kind].parse(JSON.parse(JSON.stringify(body)))

describe('送給 AI 的內容', () => {
  beforeEach(() => {
    const pinia = createPinia()
    createApp({}).use(pinia)
    setActivePinia(pinia)
  })

  /* 三種人：剛做完診斷、上了一半的課、自評過能力又指定想補的項目 */
  const people = {
    新手: [{ domains: ['frontendDev'], level: 0, hours: 3 }, {}, [], {}],
    在職進修: [{ domains: ['uiuxDesign', 'frontendDev'], level: 1, levels: { uiuxDesign: 2 }, interests: [careerTechOptions.uiux[0]], hints: careerGoals[0].keywords, hours: null }, { 'uiuxDesign.uxResearch': 55 }, [31], { 32: 0.4, 3: 1, 4: 0 }],
    指定能力: [{ domains: ['dataScience'], level: 1, skills: ['dataScience.python', 'dataScience.statistics'], hours: 7.5 }, { 'dataScience.python': 40 }, [], { 52: 0.3, 54: 1 }]
  }
  it.each(Object.entries(people))('%s：後端算出來的適配度、依據和缺口都和畫面一樣', (_, [prefs, selfSkills, known, studying]) => {
    const profile = useProfileStore(), learning = useLearningStore()
    Object.assign(profile, { prefs: { domains: [], level: null, levels: {}, skills: [], interests: [], hints: [], hours: null, ...prefs }, selfSkills, known })
    learning.enrolledIds = Object.keys(studying).map(Number)
    learning.completions = Object.fromEntries(Object.entries(studying).map(([id, part]) => {
      const lessons = getLessons(Number(id))
      return [id, Object.fromEntries(lessons.slice(0, Math.round(lessons.length * part)).map((l) => [l.no, new Date().toISOString()]))]
    }))
    const { fit, user } = useFit()
    const me = userPayload(user.value, learning.enrolledCourses)

    let compared = 0
    for (const course of courses) {
      const here = fit(course)
      if (!here) continue
      compared++
      const facts = courseFacts(received('course', { id: course.id, user: me }))
      expect(facts).toContain(`適配度 ${here.percent}%，結論是「${here.verdict.label}」`)
      for (const c of here.criteria) expect(facts).toContain(`- ${c.label}（${c.ok ? '符合' : '要留意'}）：${c.text}`)
    }
    expect(compared).toBeGreaterThan(70)

    for (const { key: path } of domains) {
      const gaps = getTopGaps(user.value.dimensionsOf(path))
      const facts = gapFacts(received('gaps', { path, hours: 5, user: me }))
      for (const g of gaps) expect(facts).toContain(`「${g.label}」：目前 ${g.current} 分，目標 ${g.target} 分，還差 ${g.gap} 分`)
    }
    for (const c of learning.enrolledCourses) expect(duration(me.enrolled.find((e) => e.id === c.id).left)).toBe(duration(c.hoursLeft))
  })

  it('上完的課全部都會送到，剩餘時數不會因為小數變成負的而被略過', () => {
    const learning = useLearningStore()
    learning.enrolledIds = courses.map((c) => c.id)
    learning.completions = Object.fromEntries(courses.map((c) => [c.id, Object.fromEntries(getLessons(c.id).map((l) => [l.no, 'x']))]))
    const { completedIds } = received('gaps', { path: 'frontendDev', hours: 5, user: userPayload(useFit().user.value, learning.enrolledCourses) }).user
    expect(completedIds).toHaveLength(courses.length)
  })

  it('測驗的答案照題目順序送出，不含使用者自己打的文字', () => {
    const answers = Object.fromEntries(quizQuestions.map((q, i) => [i, q.type === 'multi' ? [q.options[1].value, q.options[0].value] : q.options[0].value]))
    const body = careerPayload({ answers, key: 'frontendDev', level: 0, hours: 5, courses: [1, 2] })
    expect(received('career', body).answers[0]).toBe(quizQuestions[0].options[0].value)
    expect(received('career', body).answers).toHaveLength(8)

    const me = userPayload({ prefs: null, selfSkills: {}, known: [], name: '小林', email: 'ling@example.com' }, [{ id: 1, progress: 50, hoursLeft: 1.25, title: '不用送', notes: '我的筆記' }])
    expect(me).toEqual({ prefs: null, selfSkills: {}, known: [], enrolled: [{ id: 1, progress: 50, left: 1.25 }] })
  })
})

describe('AI 說明的狀態', () => {
  /* 每個測試用不同的內容，才不會用到前一個測試寫好的 */
  let requests, n = 0
  beforeEach(() => {
    vi.useFakeTimers()
    requests = []
    vi.stubGlobal('fetch', vi.fn((url, { body }) => new Promise((resolve) => {
      requests.push({ url, body: JSON.parse(body), reply: async (status, data) => { resolve({ ok: status < 400, status, json: async () => data }); await vi.advanceTimersByTimeAsync(0) } })
    })))
    return () => { vi.useRealTimers(); vi.unstubAllGlobals() }
  })
  const start = (options) => {
    const body = ref({ n: ++n }), scope = effectScope()
    return { body, scope, ai: scope.run(() => useAiText('career', () => body.value, options)) }
  }

  it('按了才寫；寫好之後換回同樣的內容不用再等', async () => {
    const { body, ai } = start()
    expect(ai).toMatchObject({ on: true, status: 'idle', text: null })
    ai.write()
    expect(ai.status).toBe('writing')
    expect(requests).toMatchObject([{ url: '/api/ai/career', body: body.value }])
    await requests[0].reply(200, { analysis: '寫好了' })
    expect(ai).toMatchObject({ status: 'done', text: { analysis: '寫好了' } })

    const before = body.value
    body.value = { n: ++n }
    await nextTick()
    expect(ai).toMatchObject({ status: 'idle', text: null })
    body.value = { ...before }
    await nextTick()
    await vi.advanceTimersByTimeAsync(0)
    expect(ai).toMatchObject({ status: 'done', text: { analysis: '寫好了' } })
    expect(requests).toHaveLength(1)
  })

  it('自動寫：一打開就送，之後連續調整只送最後一次', async () => {
    const { body, ai } = start({ auto: true })
    expect(ai.status).toBe('writing')
    await vi.advanceTimersByTimeAsync(0)
    expect(requests).toHaveLength(1)
    for (let i = 0; i < 4; i++) {
      body.value = { n: ++n }
      await nextTick()
      await vi.advanceTimersByTimeAsync(300)
    }
    expect(ai.status).toBe('writing')
    await vi.advanceTimersByTimeAsync(700)
    expect(requests).toHaveLength(2)
    expect(requests[1].body).toEqual({ n })
  })

  it('內容換了，晚到的舊回答不會蓋掉現在的', async () => {
    const { body, ai } = start({ auto: true })
    await vi.advanceTimersByTimeAsync(0)
    body.value = { n: ++n }
    await nextTick()
    await vi.advanceTimersByTimeAsync(700)
    await requests[1].reply(200, { analysis: '新的' })
    await requests[0].reply(200, { analysis: '舊的' })
    expect(ai.text).toEqual({ analysis: '新的' })
  })

  it('失敗時說原因，可以再試一次', async () => {
    const { ai } = start()
    ai.write()
    await requests[0].reply(503, { error: { code: 'ai_quota', message: '今天的 AI 額度用完了，明天再試' } })
    expect(ai).toMatchObject({ status: 'failed', error: { code: 'ai_quota', message: '今天的 AI 額度用完了，明天再試' }, text: null })
    ai.write()
    await requests[1].reply(200, { analysis: '這次好了' })
    expect(ai).toMatchObject({ status: 'done', error: null, text: { analysis: '這次好了' } })
  })
})
