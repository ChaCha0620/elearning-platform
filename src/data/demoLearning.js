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

  return { enrolledIds: [...enrolledIds], completions }
}
