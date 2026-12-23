import { defineStore } from 'pinia'

export const useScheduleStore = defineStore('schedule', {
  persist: true,
  /* plan：排課視窗儲存的結果（課程、時段、封鎖格、優先順序、排好的課表） */
  state: () => ({ plan: null }),
  actions: {
    savePlan(plan) {
      this.plan = plan
    }
  }
})
