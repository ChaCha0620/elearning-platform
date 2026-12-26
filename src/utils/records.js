/**
 * 帳號資料怎麼切成一筆一筆同步：每個 store 的每個欄位一筆，例如 learning.completions。
 * 作業含有圖片，每份各自一筆（learning.assignments/5-2），改一份不用重送全部。前端與後端共用。
 */
import { getCourse } from '../data/courses.js'
import { best, merge3, newer } from './merge.js'

export const recordFields = {
  profile: ['weeklyGoal', 'avatarColor', 'favorites', 'quiz', 'playbackSpeed', 'prefs', 'known', 'selfSkills', 'tips', 'portfolio'],
  orders: ['list'],
  learning: ['enrolledIds', 'completions', 'positions', 'lastLessons', 'quizzes', 'assignments', 'earlyCerts'],
  notes: ['items'],
  rewards: ['unlockedAt', 'usedBy'],
  schedule: ['plan'],
  cart: ['ids', 'coupon']
}
export const WORKS = 'learning.assignments'

/** 一筆最多幾個字元、一次最多送幾個字元、一個帳號總共最多幾個字元 */
export const RECORD_MAX = 700_000
export const BATCH_MAX = 2_500_000
export const ACCOUNT_MAX = 20_000_000

const plainKeys = new Set(Object.entries(recordFields).flatMap(([store, fields]) => fields.map((field) => `${store}.${field}`)).filter((key) => key !== WORKS))

export function isRecordKey(key) {
  if (plainKeys.has(key)) return true
  const [, course] = key.match(/^learning\.assignments\/(\d{1,4})-\d{1,2}$/) || []
  return Boolean(course && getCourse(course))
}

/* 這幾項是一整份的：兩邊的欄位混在一起會變成誰都沒選過的條件，或排不起來的課表 */
const whole = new Set(['schedule.plan', 'profile.quiz', 'profile.prefs'])
const firstOrBest = new Set(['learning.completions', 'learning.quizzes', 'rewards.unlockedAt'])
const byDate = (list) => [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))

/** 合併同一筆資料的兩個版本 */
export function mergeRecord(key, base, local, remote, localIsNewer) {
  if (whole.has(key) || key.startsWith(`${WORKS}/`)) return newer(local, remote, localIsNewer)
  const merged = merge3(base, local, remote, localIsNewer, firstOrBest.has(key) ? best : newer)
  return key === 'orders.list' ? byDate(merged) : merged
}
