/** 備份：把目前帳號的資料存成檔案，之後在這個或另一個瀏覽器登入後還原 */
import { getCourse } from '../data/courses.js'
import { settingsOf } from '../utils/coursePlan.js'
import { useAuthStore } from './auth.js'
import { useCartStore } from './cart.js'
import { useLearningStore } from './learning.js'
import { useNotesStore } from './notes.js'
import { useOrdersStore } from './orders.js'
import { useProfileStore } from './profile.js'
import { useRewardsStore } from './rewards.js'
import { useScheduleStore } from './schedule.js'

/** 存著個人資料的 store */
export const userStores = () => ({
  profile: useProfileStore(), orders: useOrdersStore(), learning: useLearningStore(), notes: useNotesStore(),
  rewards: useRewardsStore(), schedule: useScheduleStore(), cart: useCartStore()
})

export function createBackup(account) {
  const data = { exportedAt: new Date().toISOString(), account: { name: account.name, email: account.email } }
  for (const [key, store] of Object.entries(userStores())) data[key] = store.$state
  return JSON.stringify(data, null, 2)
}

/* 備份裡提到的每一門課 */
const coursesIn = ({ profile, orders, learning, notes, schedule, cart }) => [
  ...profile.favorites, ...profile.known, ...cart.ids, ...learning.enrolledIds, ...learning.earlyCerts,
  ...Object.keys(learning.completions), ...Object.keys(learning.assignments).map((key) => key.split('-')[0]),
  ...orders.list.flatMap((o) => o.items.map((i) => i.id)), ...notes.items.map((n) => n.courseId),
  ...(schedule.plan ? [...schedule.plan.courses.map((c) => c.id), ...schedule.plan.savedSelectedCourseIds] : [])
]
/* 作品的連結與圖片會放到頁面上，只收繳交作品時會接受的格式 */
const safeWork = ({ link, image }) => (!link || /^https?:\/\//.test(link)) && (!image || /^data:image\//.test(image))

/** 讀備份檔；不是備份或內容對不上時，丟出說得出原因的錯誤。回傳 { exportedAt, state } */
export function readBackup(text) {
  let data = null
  try {
    data = JSON.parse(text)
  } catch {
    /* 不是 JSON，和其他不認得的檔案一起擋下來 */
  }
  if (!data?.learning || !data.profile || Number.isNaN(Date.parse(data.exportedAt))) throw new Error('這不是學易點的備份檔')
  try {
    const state = Object.fromEntries(Object.entries(userStores()).map(([key, store]) => [key, store.$parse(data[key] || {})]))
    if (state.schedule.plan) settingsOf(state.schedule.plan)
    if (coursesIn(state).every(getCourse) && Object.values(state.learning.assignments).every(safeWork)) return { exportedAt: data.exportedAt, state }
  } catch {
    /* 少了必要的內容，和對不上的課程一起在下面說明 */
  }
  throw new Error('這份備份的內容不完整，沒有還原任何資料')
}

/* 換掉紀錄之前先留一份，回傳可以復原的函式；已經換成別的帳號時不動作 */
function replaceRecords(replace) {
  const auth = useAuthStore()
  const owner = auth.userId
  const before = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(userStores()).map(([key, store]) => [key, store.$state]))))
  replace()
  return () => { if (auth.userId === owner) putState(before) }
}
const putState = (state) => Object.entries(userStores()).forEach(([key, store]) => store.$patch((now) => { Object.assign(now, state[key]) }))

/** 用備份換掉目前帳號的紀錄；回傳可以復原的函式 */
export const applyBackup = (state) => replaceRecords(() => putState(state))

/** 清除目前帳號的紀錄（示範帳號會回到預設的示範資料）；回傳可以復原的函式 */
export const resetRecords = () => replaceRecords(() => Object.values(userStores()).forEach((store) => store.$restore()))
