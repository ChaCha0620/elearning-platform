/**
 * 請 AI 寫說明時送出去的內容：只有選項、課程編號、分數與時數。
 * 暱稱、Email、筆記、作業與討論都不在裡面，伺服器也只收這些（server/ai/input.js）。
 */
import { quizQuestions } from '../data/careerQuiz.js'

export const careerPayload = ({ answers, key, level, hours, courses }) =>
  ({ answers: quizQuestions.map((_, i) => answers[i]), key, level, hours, courses })

/** 後端重算適配度與能力分數要用到的資料；user 來自 useFit.js，enrolled 是 learning store 的 enrolledCourses */
export const userPayload = ({ prefs, selfSkills, known }, enrolled) => ({
  prefs: prefs && {
    domains: prefs.domains || [], level: prefs.level ?? null, levels: prefs.levels || {}, skills: prefs.skills || [],
    interests: (prefs.interests || []).map((t) => t.label), hints: prefs.hints || [], hours: prefs.hours || null
  },
  selfSkills, known,
  enrolled: enrolled.map((c) => ({ id: c.id, progress: c.progress, left: Math.max(0, c.hoursLeft) }))
})
