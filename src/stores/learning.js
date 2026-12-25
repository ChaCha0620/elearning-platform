import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { finalWorkUnit, getCurriculum, getLessons } from '../data/curriculum.js'
import { createDemoLearning } from '../data/demoLearning.js'
import { mondayOf, studyDay, toDateKey } from '../utils/week.js'
import { DEMO_ID } from './auth.js'

const DAY = 86400000

function dayNumber(at) {
  const d = studyDay(at)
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

/* 改版前只有這些課有結業測驗，其他課上完就有證書；已經拿到的證書改版後仍然有效 */
const HAD_QUIZ = [1, 2, 3, 4, 5, 7, 11, 12, 14, 15, 43, 52, 61, 70]
const keepCerts = (saved) => (saved.enrolledIds || []).filter((id) =>
  !HAD_QUIZ.includes(id) && Object.keys(saved.completions?.[id] || {}).length >= (getCourse(id)?.lessonCount ?? Infinity))

export const useLearningStore = defineStore('learning', {
  persist: 'user',
  migrate: (saved) => (saved.earlyCerts ? saved : { ...saved, earlyCerts: keepCerts(saved) }),
  /*
   * enrolledIds: number[]                             已擁有的課程
   * completions: { [courseId]: { [lessonNo]: ISO } }  完成的章節與時間
   * 進度、狀態、連續天數、能力分數全部由這兩項推算，不另外存。
   * positions:   { '課程-章節': 秒 }                   每一章看到哪裡
   * lastLessons: { [courseId]: lessonNo }          最近看的是哪一章
   * quizzes:     { [courseId]: { score, total, passedAt } }  結業測驗的最佳成績；單元測驗的 key 是 '課程-單元'
   * assignments: { '課程-單元': { text, link, image, submittedAt } }  作業與作品；image 是縮小過的 data URL
   * earlyCerts:  [courseId]                         改版前就拿到的證書
   */
  state: () => ({ enrolledIds: [], completions: {}, positions: {}, lastLessons: {}, quizzes: {}, assignments: {}, earlyCerts: [] }),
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
          instructor: c.instructor,
          category: c.categoryLabel,
          level: c.level,
          totalHours: c.hours,
          doneHours: doneSeconds / 3600,
          hoursLeft: c.hours - doneSeconds / 3600,
          totalChapters: c.lessonCount,
          completedChapters: done,
          progress: Math.round((done / c.lessonCount) * 100),
          status: done === 0 ? 'not-started' : done >= c.lessonCount ? 'completed' : 'in-progress'
        }
      }),

    enrolledCourse() {
      return (id) => this.enrolledCourses.find((c) => c.id === Number(id)) || null
    },

    /** 每個單元上完幾章，給 DotTrack 用：[{ total, done }] */
    unitProgress() {
      return (id) => getCurriculum(id).map((u) => ({ total: u.lessons.length, done: u.lessons.filter((l) => this.isLessonDone(id, l.no)).length }))
    },

    /** 接著上哪一章：從最近看的那一章往後找，後面都上完了再回頭補跳過的；全部完成時回傳 null */
    nextLesson() {
      return (id) => {
        const waiting = getLessons(id).filter((l) => !this.isLessonDone(id, l.no))
        return waiting.find((l) => l.no >= (this.lastLessons[id] || 1)) || waiting[0] || null
      }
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
      const now = studyDay(new Date())
      return Object.values(state.completions)
        .flatMap((lessons) => Object.values(lessons))
        .filter((at) => {
          const d = studyDay(at)
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
        }).length
    },

    /** 每天完成的章節數：{ 'YYYY-MM-DD': n } */
    dailyCounts: (state) => {
      const counts = {}
      for (const lessons of Object.values(state.completions)) {
        for (const at of Object.values(lessons)) {
          const key = toDateKey(studyDay(at))
          counts[key] = (counts[key] || 0) + 1
        }
      }
      return counts
    },

    /** 本週（週一起）完成章節的總時數 */
    hoursThisWeek: (state) => {
      const start = mondayOf(studyDay(new Date()))
      let seconds = 0
      for (const id of state.enrolledIds) {
        for (const l of getLessons(id)) {
          const at = state.completions[id]?.[l.no]
          if (at && studyDay(at) >= start) seconds += l.seconds
        }
      }
      return seconds / 3600
    },

    /** 完課證書：上完全部章節，而且通過驗收（實戰課交專案成果，其他課考結業測驗） */
    certificate() {
      return (id) => {
        const course = this.enrolledCourse(id)
        if (!course || course.status !== 'completed') return null
        const unit = finalWorkUnit(course.id)
        const passedAt = unit ? this.assignments[`${course.id}-${unit.index}`]?.submittedAt : this.quizzes[course.id]?.passedAt
        if (!passedAt && !this.earlyCerts.includes(course.id)) return null
        const finishedAt = Object.values(this.completions[course.id]).sort().at(-1)
        const issuedAt = passedAt > finishedAt ? passedAt : finishedAt
        const by = !passedAt ? '' : unit ? 'work' : 'quiz'
        return { course, issuedAt, by, no: `XYD-${String(course.id).padStart(3, '0')}-${issuedAt.slice(0, 10).replaceAll('-', '')}` }
      }
    },

    /** 已購課程的作業與作品；ready 表示那個單元已經上完，可以動手做了 */
    works() {
      return this.enrolledCourses.flatMap((course) => getCurriculum(course.id).filter((u) => u.assignment).map((unit) => {
        const key = `${course.id}-${unit.index}`
        return { key, course, unit, ...unit.assignment, submission: this.assignments[key] || null, ready: unit.lessons.every((l) => this.isLessonDone(course.id, l.no)) }
      }))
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
      delete this.lastLessons[id]
      this.earlyCerts = this.earlyCerts.filter((i) => i !== id)
      for (const map of [this.positions, this.assignments, this.quizzes]) {
        for (const key of Object.keys(map)) if (key.startsWith(`${id}-`)) delete map[key]
      }
    },
    /** 標記章節完成；回傳是否為第一次完成 */
    completeLesson(courseId, no) {
      const id = Number(courseId)
      if (!this.isOwned(id) || this.isLessonDone(id, no)) return false
      if (!getLessons(id).some((l) => l.no === no)) return false
      this.completions[id] = { ...this.completions[id], [no]: new Date().toISOString() }
      this.lastLessons[id] = no
      return true
    },
    /** 改回未完成：不小心按到，或想重新上一次 */
    undoLesson(courseId, no) {
      const { [no]: _, ...rest } = this.completions[courseId] || {}
      this.completions[courseId] = rest
      this.lastLessons[courseId] = no
    },
    savePosition(courseId, no, seconds) {
      const key = `${courseId}-${no}`
      if (seconds > 0) this.positions[key] = Math.floor(seconds)
      else delete this.positions[key]
      this.lastLessons[courseId] = no
    },
    /** 繳交或更新，回傳可以復原的函式；日期記第一次繳交，之後修改內容不會改變證書 */
    submitAssignment(courseId, moduleIndex, { text, link = '', image = '' }) {
      if (!this.isOwned(courseId)) return
      const key = `${courseId}-${moduleIndex}`
      const old = this.assignments[key]
      this.assignments[key] = { text: text.trim(), link: link.trim(), image, submittedAt: old?.submittedAt || new Date().toISOString() }
      return () => { if (old) this.assignments[key] = old; else delete this.assignments[key] }
    },
    /** 撤回；回傳可以復原的函式 */
    withdrawAssignment(courseId, moduleIndex) {
      const key = `${courseId}-${moduleIndex}`
      const old = this.assignments[key]
      delete this.assignments[key]
      return () => { if (old && this.isOwned(courseId)) this.assignments[key] = old }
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
