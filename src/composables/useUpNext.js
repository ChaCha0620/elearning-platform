import { computed } from 'vue'
import { useLearningStore } from '../stores/learning.js'
import { useScheduleStore } from '../stores/schedule.js'
import { nextBlock } from '../utils/agenda.js'
import { inOrder } from '../utils/fit.js'

/** 手上的課接下來該上哪一門：照課表的下一格；沒有排課，就接著上最近上過的，再來由基礎到實戰 */
export function useUpNext() {
  const learning = useLearningStore()
  const schedule = useScheduleStore()
  const lastAt = (c) => Object.values(learning.completions[c.id]).sort().at(-1)

  return computed(() => {
    const planned = nextBlock(schedule.plan, learning)
    if (planned) return learning.enrolledCourse(planned.courseId)
    const of = (status) => learning.enrolledCourses.filter((c) => c.status === status)
    const [started] = of('in-progress').sort((a, b) => lastAt(b).localeCompare(lastAt(a)))
    return started || inOrder(of('not-started'))[0] || null
  })
}
