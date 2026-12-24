import { defineStore } from 'pinia'
import { DEMO_ID } from './auth.js'

export const AVATAR_COLORS = ['#1B3A5C', '#3672B5', '#1A5C3A', '#7C3AED', '#B45309', '#BE185D']

/** 個人偏好：學習目標、頭像、收藏、測驗作答，以及全站計算適配度用的選課條件 */
export const useProfileStore = defineStore('profile', {
  persist: 'user',
  migrate: (saved) => ({ ...saved, avatarColor: AVATAR_COLORS.includes(saved.avatarColor) ? saved.avatarColor : AVATAR_COLORS[0] }),
  /*
   * quiz        { answers, done, picked, at }  斜槓潛力測驗的作答與選定的方向
   * prefs       { domains, level, skills, interests, hints, hours, source, at }  選課條件，見 utils/fit.js
   * known       [courseId]             自己標記「已經會了」的課
   * selfSkills  { '領域.能力': 分數 }    能力自評，作為能力分數的起點
   * tips        [名稱]                 按過「知道了」、不再顯示的提示
   */
  state: () => ({
    weeklyGoal: 5,
    avatarColor: AVATAR_COLORS[0],
    favorites: [],
    quiz: null,
    playbackSpeed: 1,
    prefs: null,
    known: [],
    selfSkills: {},
    tips: []
  }),
  /* 示範帳號小凌是想跨到前端的設計師 */
  seed: (userId) => (userId === DEMO_ID ? { prefs: { domains: ['frontendDev', 'uiuxDesign'], level: 1, skills: [], interests: [], hints: [], source: 'demo' } } : null),
  getters: {
    isFavorite: (state) => (id) => state.favorites.includes(Number(id)),
    isKnown: (state) => (id) => state.known.includes(Number(id))
  },
  actions: {
    /** 回傳切換後是否為收藏 */
    toggleFavorite(id) {
      const n = Number(id)
      if (this.isFavorite(n)) {
        this.favorites = this.favorites.filter((x) => x !== n)
        return false
      }
      this.favorites.push(n)
      return true
    },
    toggleKnown(id) {
      const n = Number(id)
      this.known = this.isKnown(n) ? this.known.filter((x) => x !== n) : [...this.known, n]
    },
    /** 套用診斷或測驗的結果：條件整份換掉，已經會的課與自評則累加 */
    applyDiagnosis({ prefs, known = [], selfSkills = {} }) {
      this.prefs = { ...prefs, at: new Date().toISOString() }
      this.known = [...new Set([...this.known, ...known])]
      this.selfSkills = { ...this.selfSkills, ...selfSkills }
      if (prefs.hours) this.weeklyGoal = prefs.hours
    },
    /** 只改其中幾項條件 */
    updatePrefs(patch) {
      this.applyDiagnosis({ prefs: { domains: [], level: null, skills: [], interests: [], ...this.prefs, ...patch } })
    },
    clearPrefs() {
      this.prefs = null
    },
    setWeeklyHours(hours) {
      this.weeklyGoal = hours
      if (this.prefs?.hours) this.prefs.hours = hours
    }
  }
})
