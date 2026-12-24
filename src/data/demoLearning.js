import { getCourse } from './courses.js'
import { emptyWeek, planCourses } from '../utils/coursePlan.js'
import { mondayOf, toDateKey } from '../utils/week.js'

/**
 * 示範帳號的初始學習紀錄，只在瀏覽器還沒有任何紀錄時使用一次。
 * 日期以第一次開啟網站的當天往回推：近 6 天每天都有學習，所以當天再完成
 * 一個章節就會達成「連續學習 7 天」。
 */
const enrolledIds = [1, 2, 4, 5, 7, 11, 12, 14, 43, 15]

/* 依時間先後排列：[課程 id, 已完成章節數] */
const finished = [[1, 18], [2, 24], [4, 15], [14, 18]]
const ongoing = [[5, 12], [11, 3], [12, 8], [43, 5], [15, 2]]

const PER_DAY = 3

const expand = (list) => list.flatMap(([id, count]) => Array.from({ length: count }, (_, i) => [id, i + 1]))

export function createDemoLearning(now = new Date()) {
  const completions = {}

  /* 把章節每天 3 個排到指定的「幾天前」 */
  const record = (lessons, daysAgoAt) => {
    lessons.forEach(([id, no], i) => {
      const at = new Date(now)
      at.setDate(at.getDate() - daysAgoAt(Math.floor(i / PER_DAY)))
      at.setHours(20, (i % PER_DAY) * 20, 0, 0)
      completions[id] = { ...completions[id], [no]: at.toISOString() }
    })
  }

  const recent = expand(ongoing)
  const split = recent.length - 6 * PER_DAY
  record(expand(finished), (session) => 122 - session * 4)
  record(recent.slice(0, split), (session) => 18 - session * 3)
  record(recent.slice(split), (session) => 6 - session)

  /* 課程 1、2 已通過結業測驗；4、14 上完了但還沒考，可以實際體驗領證書 */
  const passedAt = (id) => Object.values(completions[id]).sort().at(-1)
  const quizzes = {
    1: { score: 5, total: 5, passedAt: passedAt(1) },
    2: { score: 4, total: 5, passedAt: passedAt(2) }
  }

  return { enrolledIds: [...enrolledIds], completions, quizzes }
}

/* [課程 id, 章節流水號, 秒, 內容]；示範影片只有 20 秒，時間點都落在影片長度內 */
const demoNotes = [
  [5, 1, 5, 'React 渲染機制：Virtual DOM diff 演算法'],
  [5, 1, 14, 'StrictMode 會在開發環境下雙重呼叫 useEffect，上線後不會'],
  [5, 2, 6, 'useCallback 和 useMemo 的使用時機差異'],
  [5, 2, 15, 'useReducer 適合處理複雜的狀態邏輯，可替代多個 useState'],
  [5, 6, 4, 'Context 穿透多層元件時需注意重渲染效能問題'],
  [5, 6, 11, 'Provider 巢狀層級過深會造成不必要的重渲染'],
  [5, 6, 17, 'createContext 的 defaultValue 只在沒有 Provider 包裹時生效'],
  [5, 7, 8, 'useEffect 的依賴寫法要避免 object reference 陷阱'],
  [11, 1, 3, '設計系統的一致性原則：色彩、間距、字級要統一'],
  [11, 2, 9, '可用性測試應在原型階段就開始進行'],
  [11, 3, 16, '情緒板（Mood Board）有助於統一視覺方向'],
  [2, 11, 7, '閉包（Closure）保留外層函式的作用域鏈'],
  [2, 16, 12, 'Promise.all 會在任一失敗時直接 reject，注意錯誤處理'],
  /* 目前上到的章節，打開播放頁就看得到筆記 */
  [5, 13, 4, 'createSlice 一次產生 reducer 和 action，不用再自己寫 action type'],
  [5, 13, 13, '非同步寫在 createAsyncThunk，再用 extraReducers 處理載入中、成功、失敗']
]

export function createDemoNotes(now = new Date()) {
  return demoNotes.map(([courseId, lessonNo, seconds, text], i) => ({
    id: `demo-${i + 1}`, courseId, lessonNo, seconds, text,
    createdAt: new Date(now.getTime() - (demoNotes.length - i) * 86400000).toISOString()
  }))
}

/* 每週二、四晚上與週六上午有空，共 5 小時；先上正在學的三門課 */
const demoHours = { 1: [19, 20], 3: [19, 20], 5: [10] }
const demoPlanCourses = [15, 5, 12]

export function createDemoPlan(now = new Date()) {
  const { completions } = createDemoLearning(now)
  const availability = emptyWeek()
  for (const [d, hours] of Object.entries(demoHours)) for (const h of hours) availability[d][h] = true
  const startDate = mondayOf(now)
  return {
    startDate: toDateKey(startDate),
    weeklyHours: Object.values(demoHours).flat().length,
    courses: demoPlanCourses.map((id) => ({ id, title: getCourse(id).title })),
    blocks: planCourses({ courseIds: demoPlanCourses, isDone: (id, no) => Boolean(completions[id]?.[no]), availability, startDate, now }).blocks,
    savedTimeSlots: availability,
    savedSelectedCourseIds: [...demoPlanCourses],
    savedBlockedSlots: []
  }
}
