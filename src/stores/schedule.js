import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { createDemoPlan } from '../data/demoLearning.js'
import { withColors } from '../utils/coursePlan.js'
import { describeLessons } from '../utils/scheduler.js'
import { DEMO_ID } from './auth.js'

/* 還沒有 startDate 的舊課表，都是以這一天為第一週的週一 */
const LEGACY_START = '2026-03-30'

/* 課名與章節名稱改過以後，存起來的課表也要顯示現在的名稱 */
function relabel(block) {
  const lessons = getLessons(block.courseId).filter((l) => block.lessonNos?.includes(l.no))
  return { ...block, title: getCourse(block.courseId).title, ...(lessons.length && describeLessons(lessons)) }
}

/* 舊版存下來的課表補上後來才有的欄位；當時每格都是 1 小時，優先順序另外存 */
function upgrade({ savedCourseWeights: weights = {}, ...plan }) {
  return {
    startDate: LEGACY_START, span: 1, ...plan,
    courses: withColors(plan.courses.map((c) => ({ ...c, title: getCourse(c.id).title }))),
    blocks: plan.blocks.map(relabel),
    savedSelectedCourseIds: [...plan.savedSelectedCourseIds].sort((a, b) => (weights[a] ?? 0) - (weights[b] ?? 0)),
    savedBlockedSlots: (plan.savedBlockedSlots || []).map(({ hour, ...slot }) => ({ startHour: hour, ...slot }))
  }
}

export const useScheduleStore = defineStore('schedule', {
  persist: 'user',
  migrate: (saved) => ({ ...saved, plan: saved.plan ? upgrade(saved.plan) : null }),
  /*
   * plan：排好的課表，欄位見 utils/coursePlan.js 的 makePlan；課程依優先順序排列
   * startDate 是第一週的週一（YYYY-MM-DD），block.weekOffset 由它起算
   */
  state: () => ({ plan: null }),
  seed: (userId) => (userId === DEMO_ID ? { plan: createDemoPlan() } : null),
  actions: {
    savePlan(plan) {
      this.plan = plan
    },
    /** 從課表拿掉一門課；沒有課了就清空 */
    removeCourse(id) {
      if (!this.plan?.savedSelectedCourseIds.includes(id)) return
      const savedSelectedCourseIds = this.plan.savedSelectedCourseIds.filter((i) => i !== id)
      this.plan = savedSelectedCourseIds.length ? {
        ...this.plan, savedSelectedCourseIds,
        courses: this.plan.courses.filter((c) => c.id !== id),
        blocks: this.plan.blocks.filter((b) => b.courseId !== id)
      } : null
    },
    clearPlan() {
      this.plan = null
    }
  }
})
