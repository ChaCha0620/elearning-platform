// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useFinalStep } from '../src/composables/useFinalStep.js'
import { useOutlook } from '../src/composables/useOutlook.js'
import { useUpNext } from '../src/composables/useUpNext.js'
import { getQuiz, quizBank } from '../src/data/courseQuizzes.js'
import { courses, getCourse } from '../src/data/courses.js'
import { finalWorkUnit, getCurriculum, getLessons } from '../src/data/curriculum.js'
import { getHandout } from '../src/data/lessonHandouts.js'
import { getUnitQuiz, unitQuizBank } from '../src/data/unitQuizzes.js'
import { DEMO_ID, useAuthStore } from '../src/stores/auth.js'
import { useCartStore } from '../src/stores/cart.js'
import { useCommunityStore } from '../src/stores/community.js'
import { useLearningStore } from '../src/stores/learning.js'
import { useNotesStore } from '../src/stores/notes.js'
import { useOrdersStore } from '../src/stores/orders.js'
import { persistPlugin } from '../src/stores/persist.js'
import { useProfileStore } from '../src/stores/profile.js'
import { useRewardsStore } from '../src/stores/rewards.js'
import { useScheduleStore } from '../src/stores/schedule.js'
import { deleteAccount, enterAccount, leaveAccount } from '../src/stores/session.js'
import { getAgenda, toICS } from '../src/utils/agenda.js'
import { quizQuestions } from '../src/data/careerQuiz.js'
import { isQuizComplete, quizCta, rankCareers } from '../src/utils/careerQuiz.js'
import { emptyWeek, makePlan, planCourses } from '../src/utils/coursePlan.js'
import { notesToMarkdown } from '../src/utils/notesExport.js'
import { passScore } from '../src/utils/quizOptions.js'
import { calculateTotals, couponProblem, nextTier } from '../src/utils/pricing.js'
import { mondayOf } from '../src/utils/week.js'

function openPage() {
  const pinia = createPinia().use(persistPlugin)
  createApp({}).use(pinia)
  setActivePinia(pinia)
}
const password = 'password-1'
async function signUp(email) {
  const id = await useAuthStore().register({ name: email[0], email, password })
  enterAccount(id)
  return id
}
const finish = (id) => getLessons(id).forEach((l) => useLearningStore().completeLesson(id, l.no))

beforeEach(() => {
  localStorage.clear()
  openPage()
})

describe('帳號', () => {
  it('訪客沒有任何示範資料；示範帳號有', () => {
    expect(useLearningStore().enrolledIds).toEqual([])
    expect(useNotesStore().items).toEqual([])
    enterAccount(DEMO_ID)
    expect(useLearningStore().enrolledIds.length).toBeGreaterThan(0)
    expect(useNotesStore().items.length).toBeGreaterThan(0)
  })

  it('不存明碼、檢查格式與重複，密碼錯誤不能登入', async () => {
    const id = await signUp('amy@example.com')
    await nextTick()
    expect(JSON.stringify(localStorage)).not.toContain(password)
    const auth = useAuthStore()
    await expect(auth.register({ name: 'x', email: 'AMY@example.com', password })).rejects.toThrow('已經註冊')
    await expect(auth.register({ name: 'x', email: 'bad', password })).rejects.toThrow('格式')
    await expect(auth.register({ name: 'x', email: 'a@b.co', password: '1234' })).rejects.toThrow('8')
    expect(await auth.verify('amy@example.com', 'wrong-pass')).toBeNull()
    expect(await auth.verify('Amy@Example.com ', password)).toBe(id)
    await expect(auth.changePassword('nope', 'password-2')).rejects.toThrow('不正確')
    await auth.changePassword(password, 'password-2')
    expect(await auth.verify('amy@example.com', 'password-2')).toBe(id)
  })

  it('兩個帳號的資料互不影響，重新整理後仍在；刪除帳號會清掉資料', async () => {
    const a = await signUp('a@example.com')
    useLearningStore().enroll([3])
    await nextTick()
    await signUp('b@example.com')
    expect(useLearningStore().enrolledIds).toEqual([])
    enterAccount(a)
    expect(useLearningStore().enrolledIds).toEqual([3])
    await nextTick()
    openPage()
    expect(useAuthStore().userId).toBe(a)
    expect(useLearningStore().enrolledIds).toEqual([3])
    deleteAccount()
    await nextTick()
    expect(useAuthStore().isLoggedIn).toBe(false)
    expect(Object.keys(localStorage).some((k) => k.endsWith(a))).toBe(false)
  })

  it('訪客的購物車、收藏與測驗會帶進帳號，登出後不留給下一位訪客', async () => {
    useCartStore().addToCart(3)
    useProfileStore().toggleFavorite(8)
    useProfileStore().quiz = { answers: { 0: 'tech' }, done: false }
    useProfileStore().applyDiagnosis({ prefs: { domains: ['uiuxDesign'], level: 1, hours: 7 }, known: [12] })
    await signUp('a@example.com')
    expect(useCartStore().ids).toEqual([3])
    expect(useProfileStore().prefs).toMatchObject({ domains: ['uiuxDesign'], hours: 7 })
    expect(useProfileStore().known).toEqual([12])
    expect(useProfileStore().favorites).toEqual([8])
    expect(useProfileStore().quiz.answers[0]).toBe('tech')
    await nextTick()
    leaveAccount()
    expect(useCartStore().ids).toEqual([])
    expect(useProfileStore().favorites).toEqual([])
    expect(useProfileStore().prefs).toBeNull()
  })

  it('還原：示範帳號回到示範資料，其他帳號清空', async () => {
    enterAccount(DEMO_ID)
    const seeded = useLearningStore().enrolledIds.length
    useLearningStore().enrolledIds = []
    useLearningStore().$restore()
    expect(useLearningStore().enrolledIds).toHaveLength(seeded)
    await signUp('a@example.com')
    useLearningStore().enroll([3])
    useLearningStore().$restore()
    expect(useLearningStore().enrolledIds).toEqual([])
  })
})

describe('金額', () => {
  it('自己選的組合依門數打折，再套用折價券，不會低於 0', () => {
    expect(calculateTotals([1000])).toMatchObject({ subtotal: 1000, bundleDiscount: 50, couponDiscount: 0, total: 950 })
    expect(calculateTotals([1000, 1000]).total).toBe(1800)
    expect(calculateTotals([1000, 1000, 1000]).total).toBe(2400)
    expect(calculateTotals([1000, 1000, 1000, 1000, 1000]).total).toBe(3500)
    expect(calculateTotals([2000], { status: 'usable', type: 'percent', value: 20 }).total).toBe(1520)
    expect(calculateTotals([50], { status: 'usable', type: 'amount', value: 100 }).total).toBe(0)
    expect(calculateTotals([]).total).toBe(0)
    expect(nextTier(1)).toMatchObject({ count: 2 })
    expect(nextTier(4)).toBeNull()
  })
  it('用過、過期、未達門檻的折價券不折抵', () => {
    const c = { status: 'usable', type: 'amount', value: 100, minSpend: 500 }
    expect(couponProblem(c, 499)).toContain('500')
    expect(couponProblem(c, 500)).toBe('')
    for (const status of ['used', 'expired']) expect(calculateTotals([1000], { ...c, status }).couponDiscount).toBe(0)
  })
})

it('註冊 → 購買 → 上課 → 測驗 → 證書 → 折價券折抵下一筆訂單', async () => {
  await signUp('a@example.com')
  const learning = useLearningStore()
  const rewards = useRewardsStore()
  const cart = useCartStore()
  cart.addToCart(4)
  const first = useOrdersStore().checkout()
  expect(first.total).toBe(calculateTotals([getCourse(4).priceValue]).total)
  expect(cart.ids).toEqual([])
  expect(useOrdersStore().checkout()).toBeNull()

  finish(4)
  expect(learning.certificate(4)).toBeNull()
  const total = getQuiz(4).length
  learning.saveQuizResult(4, passScore(total) - 1, total, false)
  expect(learning.certificate(4)).toBeNull()
  learning.saveQuizResult(4, total, total, true)
  learning.saveQuizResult(4, 0, total, false)
  expect(learning.quizzes[4].score).toBe(total)
  expect(learning.certificate(4).no).toMatch(/^XYD-004-\d{8}$/)

  expect(rewards.sync()).toEqual(['CSS 魔法師'])
  expect(rewards.sync()).toEqual([])
  const coupon = rewards.coupons[0]
  cart.addToCart(5)
  const second = useOrdersStore().checkout({ coupon })
  expect(second.couponDiscount).toBe(100)
  expect(rewards.coupons[0].status).toBe('used')
  expect(second.id).not.toBe(first.id)
})

it('實戰課用專案成果驗收：交了才有證書，修改內容不會換日期，撤回可以復原', async () => {
  await signUp('a@example.com')
  const learning = useLearningStore()
  const course = courses.find((c) => c.level === '實戰')
  learning.enroll([course.id])
  const unit = finalWorkUnit(course.id)
  expect(unit.assignment).toMatchObject({ kind: '專案成果', title: course.work, required: true })
  finish(course.id)
  learning.saveQuizResult(course.id, 5, 5, true)
  expect(learning.certificate(course.id)).toBeNull()

  const work = (text) => ({ text, link: 'https://example.com', image: '' })
  learning.submitAssignment(course.id, unit.index, work('第一版'))
  const cert = learning.certificate(course.id)
  expect(cert.by).toBe('work')
  learning.submitAssignment(course.id, unit.index, work('第二版'))
  expect(learning.certificate(course.id).issuedAt).toBe(cert.issuedAt)
  expect(learning.works.find((w) => w.submission).submission.text).toBe('第二版')

  const undo = learning.withdrawAssignment(course.id, unit.index)
  expect(learning.certificate(course.id)).toBeNull()
  undo()
  expect(learning.certificate(course.id).no).toBe(cert.no)
})

it('上完之後提醒去驗收，拿到證書就不再提醒；基礎與進階考試，實戰交成果', async () => {
  await signUp('a@example.com')
  const learning = useLearningStore()
  const { finalOf, finalStep } = useFinalStep()
  const project = courses.find((c) => c.level === '實戰').id
  learning.enroll([1, project])
  expect([1, project].map((id) => finalOf(id).type)).toEqual(['quiz', 'work'])
  expect(finalStep(1)).toBeNull()
  finish(1)
  finish(project)
  expect(finalStep(1).to.name).toBe('courseQuiz')
  expect(finalStep(project).to.query.work).toBe(finalWorkUnit(project).index)
  learning.saveQuizResult(1, 3, 5, false)
  expect(finalStep(1)).toBeTruthy()
  learning.saveQuizResult(1, 4, 5, true)
  learning.submitAssignment(project, finalWorkUnit(project).index, { text: '成果', link: '', image: '' })
  expect([1, project].map(finalStep)).toEqual([null, null])
})

it('單元測驗的紀錄和結業測驗分開，只留最好的一次，退課時一起清掉', async () => {
  await signUp('a@example.com')
  const learning = useLearningStore()
  learning.enroll([5])
  learning.saveQuizResult('5-1', 5, 5, true)
  learning.saveQuizResult('5-1', 2, 5, false)
  expect(learning.quizzes['5-1']).toMatchObject({ score: 5, total: 5 })
  expect(learning.quizzes[5]).toBeUndefined()
  finish(5)
  expect(learning.certificate(5)).toBeNull()
  learning.drop(5)
  expect(learning.quizzes['5-1']).toBeUndefined()
})

it('改版前就拿到的證書仍然有效；還沒上完或考試沒過的不會憑空出現', async () => {
  await signUp('a@example.com')
  const [project, basic] = [courses.find((c) => c.level === '實戰').id, 13]
  const learning = useLearningStore()
  learning.enroll([project, basic, 1, 20])
  for (const id of [project, basic, 1]) finish(id)
  /* 以前存的資料沒有 earlyCerts */
  const key = Object.keys(localStorage).find((k) => k.startsWith('xueyidian:learning:'))
  const old = JSON.parse(localStorage.getItem(key))
  delete old.earlyCerts
  localStorage.setItem(key, JSON.stringify(old))
  openPage()
  const after = useLearningStore()
  expect(after.certificate(project)).toBeTruthy()
  expect(after.certificate(basic)).toBeTruthy()
  expect(after.certificate(1)).toBeNull()
  expect(after.certificate(20)).toBeNull()
  after.drop(project)
  after.enroll([project])
  expect(after.certificate(project)).toBeNull()
})

it('每門課都留下一件作品；已經有作業的課以作業當作品', () => {
  for (const c of courses) {
    const list = getCurriculum(c.id).filter((u) => u.assignment)
    expect(list.length, c.title).toBeGreaterThan(0)
    if (c.id !== 5) expect(list.map((u) => u.assignment.title)).toEqual([c.work])
  }
  expect(getCurriculum(5).filter((u) => u.assignment).map((u) => u.assignment.kind)).toEqual(['作業', '作業'])
})

it('筆記：新增、編輯、刪除後復原、匯出', async () => {
  await signUp('a@example.com')
  const notes = useNotesStore()
  expect(notes.add({ courseId: 3, lessonNo: 1, seconds: 5, text: '   ' })).toBeNull()
  notes.add({ courseId: 3, lessonNo: 2, seconds: 1, text: '後' })
  const n = notes.add({ courseId: '3', lessonNo: 1, seconds: 65.9, text: ' 先 ' })
  expect(notes.forCourse(3).map((x) => x.text)).toEqual(['先', '後'])
  notes.update(n.id, '改')
  notes.restore(notes.remove(n.id))
  expect(notes.forCourse(3)[0].text).toBe('改')
  expect(notesToMarkdown([{ title: '課', chapters: [{ name: '章', notes: [notes.forCourse(3)[0]] }] }])).toContain('- **01:05** 改')
})

it('討論區：同一瀏覽器的帳號看得到彼此；只能刪自己的；每人一票', async () => {
  const community = useCommunityStore()
  const find = (text) => community.questionsFor(3).find((q) => q.text === text)
  await community.ask({ courseId: 3, text: '訪客' })
  expect(find('訪客')).toBeUndefined()
  await signUp('a@example.com')
  await community.ask({ courseId: 3, lessonNo: 1, text: '為什麼？' })
  const { id } = find('為什麼？')
  await signUp('b@example.com')
  await community.toggleVote(3, id)
  await community.reply(3, id, '因為')
  expect(await community.remove('questions', 3, id)).toBeNull()
  expect(find('為什麼？')).toMatchObject({ helpful: 1, voted: true, removable: false })
  expect(find('為什麼？').replies).toMatchObject([{ text: '因為', removable: true }])
  await community.toggleVote(3, id)
  expect(find('為什麼？').helpful).toBe(0)

  const undo = await community.remove('replies', 3, find('為什麼？').replies[0].id)
  expect(find('為什麼？').replies).toEqual([])
  await undo()
  expect(find('為什麼？').replies).toHaveLength(1)

  await community.saveReview(3, 4, '好')
  await community.saveReview(3, 5, '更好')
  expect(community.reviewsFor(3)).toMatchObject([{ stars: 5, text: '更好', mine: true }])
  expect(await community.remove('reviews', 3, community.reviewsFor(3)[0].id)).toBeTypeOf('function')
  expect(community.reviewsFor(3)).toEqual([])
})

it('討論區：刪除問題可以復原，回覆與票數都回來；內建的標記為示範', async () => {
  const community = useCommunityStore()
  await signUp('a@example.com')
  await community.ask({ courseId: 5, text: '要刪的' })
  const { id } = community.questionsFor(5).find((q) => q.text === '要刪的')
  await community.reply(5, id, '自己補充')
  await community.toggleVote(5, id)
  const undo = await community.remove('questions', 5, id)
  await community.ask({ courseId: 5, text: '期間又問了一題' })
  expect(community.questionsFor(5).some((q) => q.id === id)).toBe(false)
  await undo()
  expect(community.questionsFor(5).find((q) => q.id === id)).toMatchObject({ helpful: 1, voted: true, replies: [{ text: '自己補充' }] })
  expect(community.questionsFor(5).filter((q) => !q.sample).map((q) => q.text).sort()).toEqual(['期間又問了一題', '要刪的'].sort())
  expect(community.questionsFor(5).some((q) => q.sample)).toBe(true)
})

describe('接下來上什麼', () => {
  /* 每天 19–21 點，照 courseIds 的順序排 */
  function savePlan(courseIds) {
    const availability = emptyWeek()
    availability.forEach((day) => { day[19] = day[20] = true })
    const learning = useLearningStore()
    const isDone = (id, no) => learning.isLessonDone(id, no)
    const now = new Date()
    const settings = { startDate: mondayOf(now), span: 1, courseIds, availability, blocked: [] }
    useScheduleStore().savePlan(makePlan({ ...settings, blocks: planCourses({ ...settings, isDone, now }).blocks }, { isDone, now }))
  }

  it('照課表的下一格；沒有排課就接著上最近上過的，再來由基礎到實戰', async () => {
    await signUp('a@example.com')
    const learning = useLearningStore()
    const next = useUpNext()
    expect(next.value).toBeNull()
    learning.enroll([5, 1, 2])
    expect(next.value.id).toBe(1)
    learning.completeLesson(5, 1)
    expect(next.value.id).toBe(5)
    savePlan([2, 5])
    expect(next.value.id).toBe(2)
    finish(2)
    expect(next.value.id).toBe(5)
    finish(5)
    expect(next.value.id).toBe(1)
  })

  it('還剩多少、哪天上完：有課表照課表，沒有課表照每週目標，不到一小時就說幾分鐘', async () => {
    await signUp('a@example.com')
    const learning = useLearningStore()
    useProfileStore().weeklyGoal = 4
    const outlook = useOutlook()
    const of = (id) => outlook(learning.enrolledCourse(id))
    learning.enroll([1, 2])
    expect(of(1)).toEqual({ left: `${getCourse(1).hours} 小時`, note: '每週 4 小時，約 2 週上完' })
    const lessons = getLessons(1)
    lessons.slice(0, -1).forEach((l) => learning.completeLesson(1, l.no))
    expect(of(1)).toEqual({ left: `${Math.round(lessons.at(-1).seconds / 60)} 分鐘`, note: '每週 4 小時，一週內上完' })
    savePlan([1])
    expect(of(1).note).toMatch(/^照課表 \d+\/\d+ 上完$/)
    expect(of(2)).toMatchObject({ link: '排進課表', to: { name: 'schedule', query: { plan: 2 } } })
  })
})

describe('課表', () => {
  const plan = {
    startDate: '2026-06-01', courses: [{ id: 3, title: 'React, 入門' }],
    blocks: [
      { courseId: 3, weekOffset: 0, dayIdx: 0, startHour: 19, span: 1, lessonNos: [1, 2], title: 'R', chapter: '1' },
      { courseId: 3, weekOffset: 0, dayIdx: 2, startHour: 19, span: 1, lessonNos: [3], title: 'R', chapter: '3' }
    ]
  }
  it('今天有課顯示今天，否則顯示接下來未完成的', async () => {
    await signUp('a@example.com')
    const learning = useLearningStore()
    learning.enroll([3])
    learning.completeLesson(3, 1)
    const monday = getAgenda(plan, learning, new Date(2026, 5, 1, 9))
    expect(monday.isToday).toBe(true)
    expect(monday.items[0]).toMatchObject({ lessonNo: 2, done: false })
    const tuesday = getAgenda(plan, learning, new Date(2026, 5, 2, 9))
    expect(tuesday).toMatchObject({ isToday: false, items: [{ dateLabel: '6/3', lessonNo: 3 }] })
    expect(getAgenda(null, learning).items).toEqual([])
  })
  it('熬夜的人：快到午夜時，00:00 的課也算今晚的課；過了午夜，前一晚的還看得到', async () => {
    await signUp('a@example.com')
    const learning = useLearningStore()
    learning.enroll([3])
    const night = { ...plan, blocks: [{ ...plan.blocks[0], dayIdx: 1, startHour: 0 }] }
    const eve = getAgenda(night, learning, new Date(2026, 5, 1, 23, 30))
    expect(eve).toMatchObject({ isToday: true, items: [{ tonight: true, dateLabel: '6/2' }] })
    expect(getAgenda(night, learning, new Date(2026, 5, 2, 0, 30))).toMatchObject({ isToday: true, items: [{ tonight: false }] })
    expect(getAgenda(night, learning, new Date(2026, 5, 2, 9)).isToday).toBe(false)
  })
  it('匯出 ics 的時間正確並跳脫逗號', () => {
    const ics = toICS(plan)
    expect(ics).toContain('DTSTART:20260601T190000\r\nDTEND:20260601T200000')
    expect(ics).toContain('SUMMARY:React\\, 入門')
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2)
  })
})

describe('內容', () => {
  it('基礎與進階課都有 5 題結業測驗；實戰課沒有測驗，改交專案成果', () => {
    for (const c of courses) {
      expect(quizBank[c.id]?.length ?? 0, c.title).toBe(c.level === '實戰' ? 0 : 5)
      expect(Boolean(finalWorkUnit(c.id)), c.title).toBe(c.level === '實戰')
    }
    expect(passScore(5)).toBe(4)
  })
  it('每題都有四個不重複的選項與解析，正解的位置和長度都猜不出來', () => {
    const all = Object.values(quizBank).flat()
    for (const [question, options, explain] of all) {
      expect(new Set(options).size, question).toBe(4)
      expect(explain, question).toBeTruthy()
    }
    expect(new Set(all.map(([question]) => question)).size).toBe(all.length)
    const longest = all.filter(([, o]) => o[0].length > Math.max(...o.slice(1).map((x) => x.length))).length
    expect(longest / all.length).toBeLessThan(0.3)
    const at = [0, 0, 0, 0]
    for (const id of Object.keys(quizBank)) getQuiz(id).forEach((q, i) => {
      expect(q.options[q.answer]).toBe(quizBank[id][i][1][0])
      at[q.answer]++
    })
    expect(Math.min(...at) / all.length).toBeGreaterThan(0.15)
  })
  it('重考時選項會換位置，正解仍然正確', () => {
    const order = (attempt) => getQuiz(1, attempt).map((q) => q.options.join())
    expect(order(1)).toEqual(order(1))
    expect(order(1)).not.toEqual(order(0))
    getQuiz(1, 3).forEach((q, i) => expect(q.options[q.answer]).toBe(quizBank[1][i][1][0]))
  })
  it('單元測驗：題數和目錄寫的一樣，答錯會指出該回頭看哪一章', () => {
    const units = courses.flatMap((c) => getCurriculum(c.id).filter((m) => m.quiz).map((m) => [c.id, m]))
    expect(units.map(([id, m]) => `${id}-${m.index}`)).toEqual(Object.keys(unitQuizBank))
    for (const [id, m] of units) {
      const bank = unitQuizBank[`${id}-${m.index}`]
      const quiz = getUnitQuiz(id, m.index, 1)
      const steps = quiz.steps()
      expect(steps).toHaveLength(m.quiz.count)
      const right = Object.fromEntries(steps.map((s) => [s.id, s.answer]))
      expect(quiz.diagnose(right)).toMatchObject({ correct: steps.length, passed: true, weakLessons: [] })
      steps.forEach((s, i) => {
        const [question, options, explain, chapter] = bank[i]
        expect(new Set(options).size, question).toBe(4)
        expect(explain, question).toBeTruthy()
        expect(s.options.find((o) => o.value === s.answer).label).toBe(options[0])
        const other = s.options.find((o) => o.value !== s.answer).value
        expect(quiz.diagnose({ ...right, [s.id]: other }).weakLessons).toEqual([m.lessons[chapter - 1].no])
      })
    }
    expect(getUnitQuiz(1, 1)).toBeNull()
  })
  it('課程 5 每一章都有講義', () => {
    getLessons(5).forEach((l) => expect(getHandout(5, l.no).points.length).toBeGreaterThan(0))
  })
  it('進入職涯測驗的按鈕，寫的是目前的狀況', () => {
    const answers = Object.fromEntries(quizQuestions.map((q, i) => [i, q.type === 'multi' ? [q.options[0].value] : q.options[0].value]))
    expect(quizCta(null, '開始測驗')).toBe('開始測驗')
    expect(quizCta({ answers: {} }, '開始測驗')).toBe('開始測驗')
    expect(quizCta({ answers: { 4: answers[4] } }, '開始測驗')).toBe('接著答，還有 7 題')
    expect(quizCta({ answers: { ...answers, 3: [] } }, '開始測驗')).toBe('接著答，還有 1 題')
    expect(quizCta({ answers, done: true }, '開始測驗')).toBe('查看測驗結果')
  })
  it('職涯測驗依興趣給出不同方向，並附上原因', () => {
    const base = Object.fromEntries(quizQuestions.map((q, i) => [i, q.type === 'multi' ? [q.options[0].value] : q.options[0].value]))
    expect(isQuizComplete(base)).toBe(true)
    expect(isQuizComplete({ ...base, 3: [] })).toBe(false)
    const top = (value, skills) => rankCareers({ ...base, 3: skills, 4: value })[0]
    expect(top('data', ['data', 'research']).key).toBe('dataScience')
    expect(top('design', ['visual', 'creativity']).key).not.toBe('dataScience')
    expect(top('data', ['data']).reasons.length).toBeGreaterThan(0)
  })
})
