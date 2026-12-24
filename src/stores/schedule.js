import { defineStore } from 'pinia'
import { createDemoPlan } from '../data/demoLearning.js'
import { withColors } from '../utils/coursePlan.js'
import { DEMO_ID } from './auth.js'

/* 還沒有 startDate 的舊課表，都是以這一天為第一週的週一 */
const LEGACY_START = '2026-03-30'

export const useScheduleStore = defineStore('schedule', {
  persist: 'user',
  /*
   * plan：排課視窗儲存的結果（課程、時段、封鎖格、排好的課表），課程依優先順序排列
   * startDate 是第一週的週一（YYYY-MM-DD），block.weekOffset 由它起算
   */
  state: () => ({ plan: null }),
  seed: (userId) => (userId === DEMO_ID ? { plan: createDemoPlan() } : null),
  getters: {
    currentPlan: (state) => state.plan && { startDate: LEGACY_START, ...state.plan, courses: withColors(state.plan.courses) }
  },
  actions: {
    savePlan(plan) {
      this.plan = plan
    },
    /** 從課表拿掉一門課；沒有課了就清空 */
    removeCourse(id) {
      if (!this.plan?.savedSelectedCourseIds.includes(id)) return
      const keep = (c) => c.id !== id
      this.plan.courses = this.plan.courses.filter(keep)
      this.plan.blocks = this.plan.blocks.filter((b) => b.courseId !== id)
      this.plan.savedSelectedCourseIds = this.plan.savedSelectedCourseIds.filter((i) => i !== id)
      if (!this.plan.courses.length) this.plan = null
    },
    clearPlan() {
      this.plan = null
    }
  }
})
