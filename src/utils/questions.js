import { getSeedQuestions } from '../data/courseExtras.js'

/** 內建的示範問答加上使用者寫的，新的在前面。repliesTo(id) 是使用者的回覆，votesOn(id) 是 { total, voted } */
export function withSeeds(courseId, questions, { repliesTo, votesOn }) {
  const seeds = getSeedQuestions(courseId).map((q) => ({ ...q, sample: true }))
  return [...seeds, ...questions]
    .map((q) => {
      const { total, voted } = votesOn(q.id)
      return { ...q, replies: [...(q.replies || []), ...repliesTo(q.id)], helpful: (q.helpful || 0) + total, voted }
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}
