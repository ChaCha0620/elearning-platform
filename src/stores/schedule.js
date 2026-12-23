import { defineStore } from 'pinia'
import { createDemoPlan } from '../data/demoLearning.js'
import { DEMO_ID } from './auth.js'

/* 還沒有 startDate 的舊課表，都是以這一天為第一週的週一 */
const LEGACY_START = '2026-03-30'

export const useScheduleStore = defineStore('schedule', {
  persist: 'user',
  /*
   * plan：排課視窗儲存的結果（課程、時段、封鎖格、優先順序、排好的課表）
   * startDate 是第一週的週一（YYYY-MM-DD），block.weekOffset 由它起算
   */
  state: () => ({ plan: null }),
  seed: (userId) => (userId === DEMO_ID ? { plan: createDemoPlan() } : null),
  getters: {
    currentPlan: (state) => state.plan && { startDate: LEGACY_START, ...state.plan }
  },
  actions: {
    savePlan(plan) {
      this.plan = plan
    },
    clearPlan() {
      this.plan = null
    }
  }
})
