import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { createDemoLearning } from '../data/demoLearning.js'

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
  persist: true,
  state: () => createDemoLearning(),
  /*
   * enrolledIds: number[]                             已擁有的課程
   * completions: { [courseId]: { [lessonNo]: ISO } }  完成的章節與時間
   * 進度、狀態、連續天數、能力分數全部由這兩項推算，不另外存。
   */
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
          instructor: c.instructor,
          category: c.categoryLabel,
          level: c.level,
          thumb: c.image,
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
    }
  },
  actions: {
    enroll(ids) {
      const fresh = ids.filter((id) => getCourse(id) && !this.isOwned(id))
      this.enrolledIds.push(...fresh)
      return fresh
    },
    /** 標記章節完成；回傳是否為第一次完成 */
    completeLesson(courseId, no) {
      const id = Number(courseId)
      if (!this.isOwned(id) || this.isLessonDone(id, no)) return false
      if (!getLessons(id).some((l) => l.no === no)) return false
      this.completions[id] = { ...this.completions[id], [no]: new Date().toISOString() }
      return true
    }
  }
})
