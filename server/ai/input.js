/**
 * 檢查前端送來要請 AI 說明的內容。只收選項代號、課程編號、分數與時數，每一項都和網站自己的資料對過，
 * 所以沒有任何使用者自己打的文字會交給 AI；分數也由後端用同一套規則重算，不直接採用。
 */
import { z } from 'zod'
import { quizQuestions } from '../../src/data/careerQuiz.js'
import { getCourse } from '../../src/data/courses.js'
import { careerGoals, careerScenarios, careerTechOptions } from '../../src/data/diagnosis/career.js'
import { domains, getDomain } from '../../src/data/domains.js'
import { pathSkills } from '../../src/data/skills.js'
import { getPathDimensions } from '../../src/utils/skillAnalysis.js'

const domain = z.enum(domains.map((d) => d.key))
const level = z.literal([0, 1, 2])
const hours = z.number().min(0.5).max(168)
const percent = z.number().min(0).max(100)
const courseId = z.number().int().refine((id) => getCourse(id))
const skillId = z.enum(Object.entries(pathSkills).flatMap(([path, { dimensions }]) => dimensions.map((d) => `${path}.${d.key}`)))

/* 瀏覽器裡的舊紀錄可能留著現在已經沒有的項目，略過就好 */
const known = (type, value) => type.safeParse(value).success
const listOf = (type, max) => z.array(z.unknown()).max(max).transform((list) => list.filter((v) => known(type, v)))
const mapOf = (key, value) => z.record(z.string(), z.unknown()).transform((map) => Object.fromEntries(Object.entries(map).filter(([k, v]) => known(key, k) && known(value, v))))

/* 感興趣的技術與情境題只收名稱，用來比對課程的關鍵字從自己的題庫查 */
const techByLabel = new Map(Object.values(careerTechOptions).flat().map((t) => [t.label, t]))
const hintWords = new Set([careerGoals, ...careerScenarios.map((q) => q.options)].flat().flatMap((o) => o.keywords))

const prefs = z.object({
  domains: listOf(domain, 6),
  level: level.nullable(),
  levels: mapOf(domain, level),
  skills: listOf(skillId, 60),
  interests: z.array(z.string()).max(20).transform((labels) => labels.flatMap((label) => techByLabel.get(label) ?? [])),
  hints: z.array(z.string()).max(80).transform((words) => words.filter((w) => hintWords.has(w))),
  hours: hours.nullable()
})

/** 適配度與能力分數要用到的資料，整理成和前端 useFit.js 一樣的形狀 */
const user = z.object({
  prefs: prefs.nullable(),
  selfSkills: mapOf(skillId, percent),
  known: listOf(courseId, 200),
  enrolled: listOf(z.object({ id: courseId, progress: percent, left: z.number().min(0).max(1000) }), 200)
}).transform(({ enrolled, ...base }) => {
  const mine = enrolled.map(({ id, progress, left }) => {
    const { title, level: courseLevel } = getCourse(id)
    return { id, title, level: courseLevel, progress, hoursLeft: left, status: progress === 0 ? 'not-started' : progress === 100 ? 'completed' : 'in-progress' }
  })
  return {
    ...base, enrolled: mine, ownedIds: mine.map((c) => c.id), completedIds: mine.filter((c) => c.status === 'completed').map((c) => c.id),
    dimensionsOf: (path) => getPathDimensions(path, mine, base)
  }
})

const answers = z.tuple(quizQuestions.map((q) => {
  const values = q.options.map((o) => o.value)
  return q.type === 'multi' ? z.array(z.enum(values)).min(1).max(q.maxSelect).transform((list) => values.filter((v) => list.includes(v))) : z.enum(values)
}))

export const inputs = {
  career: z.object({ answers, key: domain, level, hours, courses: z.array(courseId).max(6) })
    .refine(({ key, courses }) => new Set(courses).size === courses.length && courses.every((id) => getDomain(getCourse(id).category).key === key)),
  course: z.object({ id: courseId, user }).refine(({ user: { prefs: p } }) => p),
  gaps: z.object({ path: domain, hours, user })
}
