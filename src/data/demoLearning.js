import { calculateTotals } from '../utils/pricing.js'
import { emptyWeek, labelBlock, makePlan, planCourses } from '../utils/coursePlan.js'
import { packLessons } from '../utils/scheduler.js'
import { mondayOf } from '../utils/week.js'
import { getCourse } from './courses.js'
import { getLessons } from './curriculum.js'

/**
 * 示範帳號的初始學習紀錄，只在瀏覽器還沒有任何紀錄時使用一次。
 * 日期以第一次開啟網站的當天往回推：近 6 天每天都有學習，所以當天再完成
 * 一個章節就會達成「連續學習 7 天」。
 */
const enrolledIds = [1, 2, 4, 5, 7, 11, 12, 14, 43, 15]

/* 依時間先後排列：[課程 id, 已完成章節數] */
const finished = [[1, 18], [2, 24], [4, 15], [14, 18]]
const ongoing = [[5, 12], [11, 3], [12, 8], [43, 5], [15, 2]]

/* ['課程-單元', 說明] */
const demoWorks = [
  ['1-5', '把以前做過的展覽主視覺，變成一頁真的能打開的活動網頁。\n先用語義化標籤分好區塊，桌機用 Grid 排三欄，手機收成一欄。圖片原本會變形，後來固定比例再裁切才解決。'],
  ['14-4', '替健身房的預約流程做可以點的原型，找五個人試用。\n第一輪有四個人找不到「取消預約」，所以把它從設定頁移到預約卡片上；第二輪每個人都找得到。']
]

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

  /* 已經收進「我的作品」的兩件；其他課的作品留給使用者自己試 */
  const lastAt = (id) => Object.values(completions[id]).sort().at(-1)
  const assignments = Object.fromEntries(demoWorks.map(([key, text]) => [key, { text, link: '', image: '', submittedAt: lastAt(key.split('-')[0]) }]))

  /* 課程 1、2 已通過結業測驗；4、14 上完了但還沒考，可以實際體驗領證書。'5-1' 是單元測驗 */
  const quizzes = {
    1: { score: 5, total: 5, passedAt: lastAt(1) },
    2: { score: 4, total: 5, passedAt: lastAt(2) },
    '5-1': { score: 4, total: 5, passedAt: completions[5][5] }
  }

  return { enrolledIds: [...enrolledIds], completions, quizzes, assignments }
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

/* [幾天前, 付款方式, 課程]：每一門已購課程都找得到訂單，時間在開始上課之前 */
const demoOrders = [[20, 'card', [5, 7, 43, 15]], [48, 'wallet', [14, 11, 12]], [123, 'card', [1, 2, 4]]]

export function createDemoOrders(now = new Date()) {
  return demoOrders.map(([daysAgo, payment, ids], i) => {
    const at = new Date(now)
    at.setDate(at.getDate() - daysAgo)
    at.setHours(19, 30, 0, 0)
    const items = ids.map((id) => ({ id, price: getCourse(id).priceValue }))
    return {
      id: `XY${at.toLocaleDateString('sv').replaceAll('-', '')}-${String(demoOrders.length - i).padStart(3, '0')}`,
      createdAt: at.toISOString(), items, payment, ...calculateTotals(items.map((x) => x.price)), coupon: ''
    }
  })
}

/* 每週二、四晚上與週六上午有空，共 5 小時；先上完快結束的基礎課，再上兩門進階 */
const demoHours = { 1: [19, 20], 3: [19, 20], 5: [10] }
const demoPlanCourses = [12, 5, 15]

export function createDemoPlan(now = new Date()) {
  const { completions } = createDemoLearning(now)
  const isDone = (id, no) => Boolean(completions[id]?.[no])
  const availability = emptyWeek()
  for (const [d, hours] of Object.entries(demoHours)) for (const h of hours) availability[d][h] = true
  const settings = { startDate: mondayOf(now), span: 1, courseIds: [...demoPlanCourses], availability, blocked: [] }

  /* 這週前幾天的時段都照著上完了：把最近上完的章節由後往前填回去 */
  const past = Object.entries(demoHours).filter(([d]) => d < (now.getDay() + 6) % 7)
    .flatMap(([d, hours]) => hours.map((startHour) => ({ weekOffset: 0, dayIdx: Number(d), startHour, span: 1 })))
  const packs = [5, 12].flatMap((courseId) => packLessons(getLessons(courseId).filter((l) => isDone(courseId, l.no))).map((pack) => ({ courseId, ...pack })))
  const finished = past.map((slot, i) => labelBlock({ ...packs.at(i - past.length), ...slot }))

  return makePlan({ ...settings, blocks: [...finished, ...planCourses({ ...settings, isDone, now }).blocks] }, { isDone, now })
}
