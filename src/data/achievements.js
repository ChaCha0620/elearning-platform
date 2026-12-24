/**
 * 成就勳章規則。evaluate(learning) 依真實學習紀錄算出進度（0–100）與提示文字，
 * 達到 100 即解鎖。courseIds 用來在課程頁顯示「與這門課有關的成就」；
 * search 是還沒有相關課程時要帶去選課頁的條件，byLearning 表示上課就會累積。
 */
import { courses, getCourse } from './courses.js'
import { getCurriculum } from './curriculum.js'
import { getDomain } from './domains.js'

const idsWhere = (test) => courses.filter(test).map((c) => c.id)
const uiuxDomain = getDomain('uiuxDesign')
const backendDomain = getDomain('backendDev')
const uiuxBasics = idsWhere((c) => c.category === uiuxDomain.name && c.level === '基礎')
const backend = idsWhere((c) => c.category === backendDomain.name)

const finish = (...ids) => `完成${ids.map((id) => `「${getCourse(id).title}」`).join('和')}`

const isDone = (learning, id) => learning.enrolledCourse(id)?.status === 'completed'

/* 需要完成指定的每一門課 */
function finishCourses(ids) {
  return (learning) => {
    const owned = ids.map((id) => learning.enrolledCourse(id))
    const progress = Math.floor(owned.reduce((sum, c) => sum + (c?.progress || 0), 0) / ids.length)
    if (owned.every((c) => !c)) return { progress: 0, remainText: '尚未購買，購買後即可挑戰' }
    if (progress === 0) return { progress, remainText: '尚未開始，完成第一個章節吧' }
    return { progress, remainText: `課程進度 ${progress}%，${progress >= 50 ? '快完成了' : '繼續加油'}` }
  }
}

/* 進度達到門檻，而且這門課的作業都交了；goal 會畫在進度條上 */
function finishWithWork(id, goal) {
  const units = getCurriculum(id).filter((u) => u.assignment)
  return {
    goal,
    description: `「${getCourse(id).title}」完成度達 ${goal}% 且繳交作業`,
    evaluate: (learning) => {
      const progress = learning.enrolledCourse(id)?.progress
      if (progress === undefined) return { progress: 0, remainText: '尚未購買，購買後即可挑戰' }
      const left = units.filter((u) => !learning.assignments[`${id}-${u.index}`]).length
      const work = left ? `${left} 份作業` : ''
      if (progress >= goal) return left ? { progress: Math.min(progress, 99), remainText: `進度達標，再繳交 ${work}就解鎖` } : { progress: 100, remainText: '' }
      return { progress, remainText: `距離解鎖還差 ${goal - progress}%${work && `，以及 ${work}`}` }
    }
  }
}

/* 需要累積到某個數量 */
function reachCount(target, unit, count) {
  return (learning) => {
    const n = Math.min(count(learning), target)
    return {
      progress: Math.floor((n / target) * 100),
      remainText: `已達成 ${n}/${target} ${unit}，還需 ${target - n} ${unit}`
    }
  }
}

/* days：從解鎖那天起算的有效天數 */
const percentOff = (label, value, days) => ({ rewardLabel: label, discount: { type: 'percent', value, days } })
const amountOff = (label, value, minSpend, days) => ({ rewardLabel: label, discount: { type: 'amount', value, minSpend, days } })

const rules = [
  {
    name: '前端基石', symbol: '⬡', courseIds: [1, 2],
    description: finish(1, 2),
    evaluate: finishCourses([1, 2]), ...percentOff('9折・折價券', 10, 30)
  },
  {
    name: 'CSS 魔法師', symbol: '✦', courseIds: [4],
    description: finish(4),
    evaluate: finishCourses([4]), ...amountOff('NT$100 折價券', 100, 500, 60)
  },
  {
    name: '原型達人', symbol: '◈', courseIds: [14],
    description: finish(14),
    evaluate: finishCourses([14]), ...percentOff('8折・折價券', 20, 30)
  },
  {
    name: '學習先鋒', symbol: '🏅', courseIds: [],
    description: '累計購買 10 堂以上課程',
    evaluate: reachCount(10, '堂', (l) => l.enrolledIds.length),
    rewardLabel: '限定頭像框', rewardNote: '已套用至個人資料'
  },
  {
    name: 'React 架構大師', symbol: '⚛', courseIds: [5],
    ...finishWithWork(5, 90), ...percentOff('8折・折價券', 20, 30)
  },
  {
    name: 'Figma 高手', symbol: '△', courseIds: [12],
    description: finish(12),
    evaluate: finishCourses([12]), ...percentOff('9折・折價券', 10, 30)
  },
  {
    name: '設計系統師', symbol: '❖', courseIds: [15],
    description: finish(15),
    evaluate: finishCourses([15]), ...percentOff('9折・折價券', 10, 30)
  },
  {
    name: 'TypeScript 精通', symbol: 'TS', courseIds: [7],
    description: finish(7),
    evaluate: finishCourses([7]), ...percentOff('9折・折價券', 10, 30)
  },
  {
    name: '設計新星', symbol: '◎', courseIds: uiuxBasics, search: { domain: uiuxDomain.name },
    description: '完成 3 堂 UI/UX 基礎課程',
    evaluate: reachCount(3, '堂', (l) => uiuxBasics.filter((id) => isDone(l, id)).length),
    ...percentOff('9折・折價券', 10, 30)
  },
  {
    name: '全端探索者', symbol: '⬢', courseIds: backend, search: { domain: backendDomain.name },
    description: '完成至少 1 堂後端開發課程',
    evaluate: (l) => {
      const best = l.enrolledCourses
        .filter((c) => backend.includes(c.id))
        .sort((a, b) => b.progress - a.progress)[0]
      return best
        ? { progress: best.progress, remainText: `「${best.title}」進度 ${best.progress}%` }
        : { progress: 0, remainText: '尚未購買後端課程' }
    },
    ...percentOff('9折・折價券', 10, 30)
  },
  {
    name: '跨域學習者', symbol: '🌐', courseIds: [],
    description: '在 3 個以上領域各完成至少 1 堂課',
    evaluate: reachCount(3, '個領域', (l) =>
      new Set(l.enrolledCourses.filter((c) => c.status === 'completed').map((c) => c.category)).size),
    ...percentOff('8折・折價券', 20, 30)
  },
  {
    name: '連續學習 7 天', symbol: '🔥', courseIds: [], byLearning: true,
    description: '連續 7 天都有完成章節',
    evaluate: (l) => {
      if (l.longestStreak >= 7) return { progress: 100, remainText: '' }
      const n = l.currentStreak
      return { progress: Math.floor((n / 7) * 100), remainText: n ? `目前連續 ${n} 天，再 ${7 - n} 天就達成` : '完成一章就開始計算連續天數' }
    },
    rewardLabel: '學習動力徽章', rewardNote: '成就永久保留'
  }
]

export function getBadges(learning) {
  return rules.map(({ evaluate, ...badge }) => {
    const { progress, remainText } = evaluate(learning)
    const unlocked = progress >= 100
    return { ...badge, progress, remainText: unlocked ? '' : remainText, status: unlocked ? 'unlocked' : 'locked' }
  })
}
