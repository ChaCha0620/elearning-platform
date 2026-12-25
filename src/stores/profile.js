import { defineStore } from 'pinia'
import { levelOfScore } from '../utils/fit.js'
import { DEMO_ID } from './auth.js'

export const AVATAR_COLORS = ['#1B3A5C', '#3672B5', '#1A5C3A', '#7C3AED', '#B45309', '#BE185D']

const domainOf = (skillId) => skillId.split('.')[0]

/* 舊資料只有一個整體程度：改成記在當時選的領域；其他自評過的領域用分數推估 */
function splitLevels(prefs, selfSkills = {}) {
  if (!prefs || prefs.levels) return prefs
  const scores = {}
  for (const [id, score] of Object.entries(selfSkills)) (scores[domainOf(id)] ??= []).push(score)
  const levels = Object.fromEntries(Object.entries(scores).map(([d, list]) => [d, levelOfScore(list.reduce((s, v) => s + v, 0) / list.length)]))
  const { domains = [], level = null } = prefs
  if (level != null) domains.forEach((d) => { levels[d] = level })
  return { ...prefs, level: domains.length ? null : level, levels }
}

/** 個人偏好：學習目標、頭像、收藏、測驗作答，以及全站計算適配度用的選課條件 */
export const useProfileStore = defineStore('profile', {
  persist: 'user',
  migrate: (saved) => ({
    ...saved,
    avatarColor: AVATAR_COLORS.includes(saved.avatarColor) ? saved.avatarColor : AVATAR_COLORS[0],
    ...(saved.prefs && { prefs: splitLevels(saved.prefs, saved.selfSkills) })
  }),
  /*
   * quiz        { answers, done, picked, at }  斜槓潛力測驗的作答與選定的方向
   * prefs       { domains, levels, level, skills, interests, hints, hours, source, at }  選課條件，見 utils/fit.js
   *             levels 是 { 領域: 程度 }；level 只給還沒決定方向的人用
   * known       [courseId]             自己標記「已經會了」的課
   * selfSkills  { '領域.能力': 分數 }    測驗或自評的能力，作為能力分數的起點
   * tips        [名稱]                 按過「知道了」、不再顯示的提示
   * portfolio   { intro, contact, hidden: ['課程-單元'] }  作品集上的介紹、聯絡方式與不放進去的作品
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
    tips: [],
    portfolio: { intro: '', contact: '', hidden: [] }
  }),
  /* 示範帳號小凌是想跨到前端的設計師 */
  seed: (userId) => (userId === DEMO_ID ? { prefs: { domains: ['frontendDev', 'uiuxDesign'], level: null, levels: { frontendDev: 1, uiuxDesign: 1 }, skills: [], interests: [], hints: [], source: 'demo' } } : null),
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
    /**
     * 套用診斷或測驗的結果：條件整份換掉，已經會的課與能力分數則累加。
     * prefs.level 是對 prefs.domains 說的程度，會分別記到 levels；assume 表示只是推測，不覆蓋說過或測過的。
     */
    applyDiagnosis({ prefs, known = [], selfSkills = {}, assume = false }) {
      const { domains = [], level = null } = prefs
      const before = this.prefs?.levels || {}
      const levels = { ...before, ...prefs.levels }
      if (level != null) domains.forEach((d) => { levels[d] = assume ? before[d] ?? level : level })
      /* 改口說了不同的程度，那個領域之前的逐項分數就不再適用 */
      const kept = Object.entries(this.selfSkills).filter(([id]) => before[domainOf(id)] === levels[domainOf(id)])
      this.prefs = { ...prefs, level: domains.length ? null : level, levels, at: new Date().toISOString() }
      this.known = [...new Set([...this.known, ...known])]
      this.selfSkills = { ...Object.fromEntries(kept), ...selfSkills }
      if (prefs.hours) this.weeklyGoal = prefs.hours
    },
    /** 只改其中幾項條件 */
    updatePrefs(patch, { assume = false } = {}) {
      this.applyDiagnosis({ prefs: { domains: [], level: null, skills: [], interests: [], ...this.prefs, ...patch }, assume })
    },
    /** 記下某個領域的程度與各項能力，不改變想學的方向；還沒有方向時才用它當方向 */
    rateDomain(domain, level, selfSkills, source) {
      const prefs = this.prefs || { domains: [domain], level: null, skills: [], interests: [], source }
      this.applyDiagnosis({ prefs: { ...prefs, levels: { ...prefs.levels, [domain]: level } }, selfSkills })
    },
    /** 清除選課條件，包含說過的程度與逐項分數；回傳可以復原的函式 */
    clearPrefs() {
      const { prefs, selfSkills } = this
      this.prefs = null
      this.selfSkills = {}
      return () => { this.prefs = prefs; this.selfSkills = selfSkills }
    },
    /** 每週能上課幾小時：有選課條件的人，適配度的「時間」也跟著算 */
    setWeeklyHours(hours) {
      this.weeklyGoal = hours
      if (this.prefs) this.prefs.hours = hours
    }
  }
})
