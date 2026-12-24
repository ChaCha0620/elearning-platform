import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { useScheduleStore } from '../stores/schedule.js'
import { finishOf } from '../utils/agenda.js'
import { weeksFor } from '../utils/fit.js'
import { duration } from '../utils/format.js'

/**
 * 一門已購課程還剩多少、什麼時候會上完：看得到終點，才不會只看到一大串還沒上的章節。
 * course 是 learning.enrolledCourses 的一筆；回傳 { left, note }，還沒排進課表時是 { left, link, to }
 */
export function useOutlook() {
  const learning = useLearningStore()
  const profile = useProfileStore()
  const schedule = useScheduleStore()

  return (course) => {
    const left = duration(course.hoursLeft)
    const at = finishOf(schedule.plan, course.id, learning)
    if (at) return { left, note: `照課表 ${at.getMonth() + 1}/${at.getDate()} 上完` }
    if (!schedule.plan) {
      const weeks = weeksFor(course.hoursLeft, profile.weeklyGoal)
      return { left, note: `每週 ${profile.weeklyGoal} 小時，${weeks > 1 ? `約 ${weeks} 週` : '一週內'}上完` }
    }
    /* 排過但錯過了，就到課表頁一鍵重排；還沒排的直接帶著這門課去排 */
    const planned = schedule.plan.savedSelectedCourseIds.includes(course.id)
    return { left, link: planned ? '課表要重新排' : '排進課表', to: { name: 'schedule', query: planned ? {} : { plan: course.id } } }
  }
}
