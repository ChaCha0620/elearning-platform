import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api } from '../utils/api.js'
import { withSeeds } from '../utils/questions.js'
import { useAuthStore } from './auth.js'
import { useSyncStore } from './sync.js'

const FRESH = 30_000
const NOTHING = { questions: [], replies: [], votes: {}, reviews: [] }
const send = (path, method, body) => api(`/community${path}`, { method, body })

/* 伺服器要看得到「已購課程」與進度，才能確認可不可以發言 */
async function shareProgress() {
  const error = await useSyncStore().syncNow()
  if (error) throw error
}

/** 存在後端、所有人共用的問答與評價；看過的課程暫存在記憶體，不寫進瀏覽器 */
export const useCloudCommunity = defineStore('community-cloud', () => {
  const auth = useAuthStore()
  const courses = ref({}) // { [courseId]: 後端給的內容 }
  const trouble = ref('')
  const reads = {} // { [courseId]: { who, at, done } }  上次讀的時候

  /** 剛讀過的不用再讀；換了人登入時，「可以刪除」與「有幫助」也不同，所以要重讀 */
  function load(courseId, { again = false } = {}) {
    const last = reads[courseId]
    if (!again && last?.who === auth.cloudId && Date.now() - last.at < FRESH) return last.done
    const read = { who: auth.cloudId, at: Date.now() }
    reads[courseId] = read
    read.done = send(`/courses/${courseId}`).then((data) => {
      if (reads[courseId] !== read) return
      courses.value[courseId] = data
      trouble.value = ''
    }, (error) => {
      delete reads[courseId]
      trouble.value = error.message
    })
    return read.done
  }
  /* 改完之後重讀一次，看到的就是伺服器上真正的樣子 */
  async function change(courseId, path, method, body) {
    await send(path, method, body)
    await load(courseId, { again: true })
  }

  return {
    courses, trouble, load,
    questionsFor: computed(() => (courseId) => {
      const { questions, replies, votes } = courses.value[courseId] || NOTHING
      return withSeeds(courseId, questions, {
        repliesTo: (id) => replies.filter((r) => r.questionId === id),
        votesOn: (id) => votes[id] || { total: 0, voted: false }
      })
    }),
    reviewsFor: computed(() => (courseId) => (courses.value[courseId] || NOTHING).reviews),

    async ask({ courseId, lessonNo = null, text }) {
      await shareProgress()
      await change(courseId, `/courses/${courseId}/questions`, 'POST', { text, lessonNo })
    },
    reply: (courseId, questionId, text) => change(courseId, `/questions/${questionId}/replies`, 'POST', { text }),
    /** 先改畫面再送出，失敗時改回來 */
    async toggleVote(courseId, questionId) {
      const course = (courses.value[courseId] ??= structuredClone(NOTHING))
      const before = course.votes[questionId] || { total: 0, voted: false }
      const on = !before.voted
      course.votes[questionId] = { total: before.total + (on ? 1 : -1), voted: on }
      try {
        await send(`/questions/${questionId}/vote`, 'PUT', { on })
      } catch (error) {
        course.votes[questionId] = before
        throw error
      }
    },
    async remove(kind, courseId, id) {
      await change(courseId, `/${kind}/${id}`, 'DELETE')
      return () => change(courseId, `/${kind}/${id}/restore`, 'POST')
    },
    async saveReview(courseId, stars, text) {
      await shareProgress()
      await change(courseId, `/courses/${courseId}/review`, 'PUT', { stars, text })
    }
  }
})
