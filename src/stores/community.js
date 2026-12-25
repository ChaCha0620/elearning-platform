import { defineStore } from 'pinia'
import { getSeedQuestions } from '../data/courseExtras.js'
import { createId } from '../utils/id.js'
import { useAuthStore } from './auth.js'

const now = () => new Date().toISOString()

/**
 * 問答與評價。同一個瀏覽器的所有帳號共用，所以換帳號也看得到彼此的提問。
 * 內建的示範問答放在 courseExtras.js，這裡只存使用者新增的內容。
 */
export const useCommunityStore = defineStore('community', {
  persist: true,
  state: () => ({
    questions: [], // { id, courseId, lessonNo, userId, author, text, createdAt }
    replies: {}, // { [questionId]: [{ id, userId, author, text, createdAt }] }
    votes: {}, // { [questionId]: [userId] }
    reviews: [] // { courseId, userId, author, stars, text, createdAt }
  }),
  getters: {
    questionsFor() {
      const me = useAuthStore().userId
      return (courseId) =>
        [...getSeedQuestions(courseId), ...this.questions.filter((q) => q.courseId === Number(courseId))]
          .map((q) => {
            const voters = this.votes[q.id] || []
            return {
              ...q,
              replies: [...(q.replies || []), ...(this.replies[q.id] || [])],
              helpful: (q.helpful || 0) + voters.length,
              voted: voters.includes(me),
              mine: q.userId === me
            }
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    },
    reviewsFor: (state) => (courseId) => state.reviews.filter((r) => r.courseId === Number(courseId))
  },
  actions: {
    ask({ courseId, lessonNo = null, text }) {
      const auth = useAuthStore()
      const value = text.trim()
      if (!value || !auth.isLoggedIn) return null
      const q = {
        id: createId('q'), courseId: Number(courseId), lessonNo, userId: auth.userId,
        author: auth.userName, text: value, createdAt: now()
      }
      this.questions.push(q)
      return q
    },
    reply(questionId, text) {
      const auth = useAuthStore()
      const value = text.trim()
      if (!value || !auth.isLoggedIn) return
      const item = { id: createId('r'), userId: auth.userId, author: auth.userName, text: value, createdAt: now() }
      this.replies[questionId] = [...(this.replies[questionId] || []), item]
    },
    toggleVote(questionId) {
      const auth = useAuthStore()
      if (!auth.isLoggedIn) return
      const voters = this.votes[questionId] || []
      this.votes[questionId] = voters.includes(auth.userId)
        ? voters.filter((v) => v !== auth.userId)
        : [...voters, auth.userId]
    },
    /** 刪除自己的問題；回傳可以復原的函式 */
    removeQuestion(id) {
      const me = useAuthStore().userId
      const question = this.questions.find((q) => q.id === id && q.userId === me)
      if (!question) return null
      const { [id]: replies } = this.replies
      const { [id]: votes } = this.votes
      this.questions = this.questions.filter((q) => q.id !== id)
      delete this.replies[id]
      delete this.votes[id]
      return () => {
        this.questions.push(question)
        if (replies) this.replies[id] = replies
        if (votes) this.votes[id] = votes
      }
    },
    /** 每人每門課一則，再次送出會覆蓋 */
    saveReview(courseId, stars, text) {
      const auth = useAuthStore()
      const id = Number(courseId)
      this.reviews = this.reviews.filter((r) => r.courseId !== id || r.userId !== auth.userId)
      this.reviews.unshift({
        courseId: id, userId: auth.userId, author: auth.userName, stars, text: text.trim(), createdAt: now()
      })
    }
  }
})
