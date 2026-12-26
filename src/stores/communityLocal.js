import { defineStore } from 'pinia'
import { createId } from '../utils/id.js'
import { withSeeds } from '../utils/questions.js'
import { useAuthStore } from './auth.js'

const now = () => new Date().toISOString()

/** 只存在這個瀏覽器的問答與評價；同一個瀏覽器的帳號共用，換帳號也看得到彼此的提問 */
export const useLocalCommunity = defineStore('community', {
  persist: true,
  /* 以前的評價沒有 id */
  migrate: (saved) => ({ ...saved, reviews: (saved.reviews || []).map((r) => ({ id: `v${r.courseId}-${r.userId}`, ...r })) }),
  state: () => ({
    questions: [], // { id, courseId, lessonNo, userId, author, text, createdAt }
    replies: {}, // { [questionId]: [{ id, userId, author, text, createdAt }] }
    votes: {}, // { [questionId]: [userId] }
    reviews: [] // { id, courseId, userId, author, stars, text, createdAt }
  }),
  getters: {
    trouble: () => '',
    questionsFor() {
      const me = useAuthStore().userId
      const own = (item) => ({ ...item, removable: item.userId === me })
      return (courseId) => withSeeds(courseId, this.questions.filter((q) => q.courseId === Number(courseId)).map(own), {
        repliesTo: (id) => (this.replies[id] || []).map(own),
        votesOn: (id) => ({ total: this.votes[id]?.length || 0, voted: Boolean(this.votes[id]?.includes(me)) })
      })
    },
    reviewsFor() {
      const me = useAuthStore().userId
      return (courseId) => this.reviews.filter((r) => r.courseId === Number(courseId)).map((r) => ({ ...r, mine: r.userId === me, removable: r.userId === me }))
    }
  },
  actions: {
    async load() {},
    async ask({ courseId, lessonNo = null, text }) {
      const { isLoggedIn, userId, userName } = useAuthStore()
      const value = text.trim()
      if (!value || !isLoggedIn) return
      this.questions.push({ id: createId('q'), courseId: Number(courseId), lessonNo, userId, author: userName, text: value, createdAt: now() })
    },
    async reply(courseId, questionId, text) {
      const { isLoggedIn, userId, userName } = useAuthStore()
      const value = text.trim()
      if (!value || !isLoggedIn) return
      this.replies[questionId] = [...(this.replies[questionId] || []), { id: createId('r'), userId, author: userName, text: value, createdAt: now() }]
    },
    async toggleVote(courseId, questionId) {
      const { isLoggedIn, userId } = useAuthStore()
      if (!isLoggedIn) return
      const voters = this.votes[questionId] || []
      this.votes[questionId] = voters.includes(userId) ? voters.filter((v) => v !== userId) : [...voters, userId]
    },
    async remove(kind, courseId, id) {
      const me = useAuthStore().userId
      /* 回覆分開放在各自的問題底下，先找出它在哪一個 */
      const parent = kind === 'replies' && Object.keys(this.replies).find((key) => this.replies[key].some((r) => r.id === id))
      const list = () => (parent ? this.replies[parent] : this[kind])
      const put = (next) => { if (parent) this.replies[parent] = next; else this[kind] = next }
      const item = list().find((i) => i.id === id && i.userId === me)
      if (!item) return null
      const { [id]: replies } = this.replies
      const { [id]: votes } = this.votes
      put(list().filter((i) => i.id !== id))
      delete this.replies[id]
      delete this.votes[id]
      return async () => {
        put([...list(), item])
        if (replies) this.replies[id] = replies
        if (votes) this.votes[id] = votes
      }
    },
    /** 每人每門課一則，再次送出會覆蓋 */
    async saveReview(courseId, stars, text) {
      const { userId, userName } = useAuthStore()
      const review = { id: `v${courseId}-${userId}`, courseId: Number(courseId), userId, author: userName, stars, text: text.trim(), createdAt: now() }
      this.reviews = [review, ...this.reviews.filter((r) => r.id !== review.id)]
    }
  }
})
