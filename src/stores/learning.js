import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { createDemoLearning } from '../data/demoLearning.js'
import { getQuiz } from '../data/courseQuizzes.js'
import { mondayOf, toDateKey } from '../utils/week.js'
import { DEMO_ID } from './auth.js'

const DAY = 86400000

function dayNumber(date) {
  const d = new Date(date)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY)
}

/** 所有完成紀錄對應的日期（不重複、由小到大） */
function activeDays(completions) {
  const days = new Set()
  for (const lessons of Object.values(completions)) {
    for (const at of Object.values(lessons)) days.add(dayNumber(at))
  }
  return [...days].sort((a, b) => a - b)
}

export const useLearningStore = defineStore('learning', {
  persist: 'user',
  /*
   * enrolledIds: number[]                             已擁有的課程
   * completions: { [courseId]: { [lessonNo]: ISO } }  完成的章節與時間
   * 進度、狀態、連續天數、能力分數全部由這兩項推算，不另外存。
   * positions:   { '課程-章節': 秒 }                   上次看到哪裡
   * quizzes:     { [courseId]: { score, total, passedAt } }  測驗最佳成績
   * assignments: { '課程-單元': { text, link, submittedAt } }
   */
  state: () => ({ enrolledIds: [], completions: {}, positions: {}, quizzes: {}, assignments: {} }),
  seed: (userId) => (userId === DEMO_ID ? createDemoLearning() : null),
  getters: {
    isOwned: (state) => (id) => state.enrolledIds.includes(Number(id)),

    isLessonDone: (state) => (id, no) => Boolean(state.completions[id]?.[no]),

    /** 已購課程，附上由完成紀錄推算的進度 */
    enrolledCourses: (state) =>
      state.enrolledIds.map((id) => {
        const c = getCourse(id)
        const done = Object.keys(state.completions[id] || {}).length
        const doneSeconds = getLessons(id).reduce(
          (sum, l) => sum + (state.completions[id]?.[l.no] ? l.seconds : 0), 0
        )
        return {
          id,
          title: c.title,
          image: c.image,
          instructor: c.instructor,
          category: c.categoryLabel,
          level: c.level,
          totalHours: c.hours,
          doneHours: doneSeconds / 3600,
          totalChapters: c.lessonCount,
          completedChapters: done,
          progress: Math.round((done / c.lessonCount) * 100),
          status: done === 0 ? 'not-started' : done >= c.lessonCount ? 'completed' : 'in-progress'
        }
      }),

    enrolledCourse() {
      return (id) => this.enrolledCourses.find((c) => c.id === Number(id)) || null
    },

    /** 下一個還沒完成的章節；全部完成時回傳 null */
    nextLesson() {
      return (id) => getLessons(id).find((l) => !this.isLessonDone(id, l.no)) || null
    },

    /** 目前連續學習天數（今天還沒學時，算到昨天為止） */
    currentStreak: (state) => {
      const days = activeDays(state.completions)
      const today = dayNumber(new Date())
      if (!days.length || today - days.at(-1) > 1) return 0
      let streak = 1
      for (let i = days.length - 1; i > 0 && days[i] - days[i - 1] === 1; i--) streak++
      return streak
    },

    longestStreak: (state) => {
      let longest = 0
      let run = 0
      let prev = null
      for (const d of activeDays(state.completions)) {
        run = prev !== null && d - prev === 1 ? run + 1 : 1
        longest = Math.max(longest, run)
        prev = d
      }
      return longest
    },

    completedThisMonth: (state) => {
      const now = new Date()
      return Object.values(state.completions)
        .flatMap((lessons) => Object.values(lessons))
        .filter((at) => {
          const d = new Date(at)
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
        }).length
    },

    /** 每天完成的章節數：{ 'YYYY-MM-DD': n } */
    dailyCounts: (state) => {
      const counts = {}
      for (const lessons of Object.values(state.completions)) {
        for (const at of Object.values(lessons)) {
          const key = toDateKey(new Date(at))
          counts[key] = (counts[key] || 0) + 1
        }
      }
      return counts
    },

    /** 本週（週一起）完成章節的總時數 */
    hoursThisWeek: (state) => {
      const start = mondayOf(new Date())
      let seconds = 0
      for (const id of state.enrolledIds) {
        for (const l of getLessons(id)) {
          const at = state.completions[id]?.[l.no]
          if (at && new Date(at) >= start) seconds += l.seconds
        }
      }
      return seconds / 3600
    },

    /** 最近一次有完成章節、而且還沒上完的課程 */
    recentCourse() {
      const lastAt = (c) => Object.values(this.completions[c.id] || {}).sort().at(-1) || ''
      return this.enrolledCourses
        .filter((c) => c.status !== 'completed')
        .sort((a, b) => lastAt(b).localeCompare(lastAt(a)))[0] || null
    },

    /** 完課證書：上完全部章節；有結業測驗的課還要通過測驗 */
    certificate() {
      return (id) => {
        const course = this.enrolledCourse(id)
        if (!course || course.status !== 'completed') return null
        const finishedAt = Object.values(this.completions[id]).sort().at(-1)
        const passedAt = this.quizzes[id]?.passedAt
        if (getQuiz(id) && !passedAt) return null
        const issuedAt = passedAt && passedAt > finishedAt ? passedAt : finishedAt
        return { course, issuedAt, no: `XYD-${String(id).padStart(3, '0')}-${issuedAt.slice(0, 10).replaceAll('-', '')}` }
      }
    }
  },
  actions: {
    enroll(ids) {
      const fresh = ids.filter((id) => getCourse(id) && !this.isOwned(id))
      this.enrolledIds.push(...fresh)
      return fresh
    },
    /** 收回一門課與它的學習紀錄 */
    drop(id) {
      this.enrolledIds = this.enrolledIds.filter((i) => i !== id)
      delete this.completions[id]
      delete this.quizzes[id]
      for (const map of [this.positions, this.assignments]) {
        for (const key of Object.keys(map)) if (key.startsWith(`${id}-`)) delete map[key]
      }
    },
    /** 標記章節完成；回傳是否為第一次完成 */
    completeLesson(courseId, no) {
      const id = Number(courseId)
      if (!this.isOwned(id) || this.isLessonDone(id, no)) return false
      if (!getLessons(id).some((l) => l.no === no)) return false
      this.completions[id] = { ...this.completions[id], [no]: new Date().toISOString() }
      return true
    },
    savePosition(courseId, no, seconds) {
      const key = `${courseId}-${no}`
      if (seconds > 0) this.positions[key] = Math.floor(seconds)
      else delete this.positions[key]
    },
    submitAssignment(courseId, moduleIndex, { text, link }) {
      if (!this.isOwned(courseId)) return
      this.assignments[`${courseId}-${moduleIndex}`] = {
        text: text.trim(), link: link.trim(), submittedAt: new Date().toISOString()
      }
    },
    withdrawAssignment(courseId, moduleIndex) {
      delete this.assignments[`${courseId}-${moduleIndex}`]
    },
    /** 只保留最佳成績；通過時間記第一次通過 */
    saveQuizResult(courseId, score, total, passed) {
      const prev = this.quizzes[courseId]
      this.quizzes[courseId] = {
        score: Math.max(score, prev?.score ?? 0),
        total,
        passedAt: prev?.passedAt || (passed ? new Date().toISOString() : null)
      }
    }
  }
})
