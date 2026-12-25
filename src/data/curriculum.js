/**
 * 課程大綱（課程內容頁、播放頁、課表共用）
 *
 * 單元與章節名稱寫在 syllabus/（一個領域一個檔案），時數以 courses.js 為準。
 * 每一章固定分成三小段：觀念、跟著做、換你試，時間不夠可以只學一段。
 */
import { getCourse } from './courses.js'
import backend from './syllabus/backend.js'
import data from './syllabus/data.js'
import frontend from './syllabus/frontend.js'
import graphic from './syllabus/graphic.js'
import product from './syllabus/product.js'
import uiux from './syllabus/uiux.js'

const syllabus = { ...frontend, ...uiux, ...backend, ...data, ...graphic, ...product }

/** 單元裡的測驗與作業，key 是「課程-單元」 */
const unitExtras = {
  '5-1': { quiz: { title: 'Hooks 基礎', count: 5 } },
  '5-2': { assignment: '重構購物車狀態' },
  '5-3': { assignment: 'todo app 狀態重構' }
}

/** 一章的三小段與各占多少時間 */
export const lessonSteps = [
  { key: '觀念', share: 0.28, desc: '先知道為什麼' },
  { key: '跟著做', share: 0.42, desc: '一步一步操作' },
  { key: '換你試', share: 0.3, desc: '自己做一次' }
]
/** 這一章的三小段各從第幾秒到第幾秒 */
export function stepsOf(seconds) {
  let from = 0
  return lessonSteps.map((s, i) => {
    const to = i === lessonSteps.length - 1 ? seconds : Math.round(from + seconds * s.share)
    const step = { ...s, from, to, minutes: Math.max(1, Math.round((to - from) / 60)) }
    from = to
    return step
  })
}

/** 「單元 > 成果」換行「章 | 章 | 章」→ [{ title, result, lessons }] */
function parseSyllabus(id) {
  const lines = syllabus[id].trim().split('\n')
  return Array.from({ length: lines.length / 2 }, (_, i) => {
    const [title, result] = lines[i * 2].split(' > ')
    return { title, result, lessons: lines[i * 2 + 1].split(' | '), ...unitExtras[`${id}-${i + 1}`] }
  })
}

/*
 * 單元的作業 { kind, title, required }
 * 每門課的最後一個單元都留下一件作品：實戰課用它驗收（required），其他課想放進作品集再交。
 * 單元裡已經有作業的課（unitExtras）以作業當作品。
 */
function assignmentOf(course, mod, isLast, hasOwn) {
  if (mod.assignment) return { kind: '作業', title: mod.assignment, required: false }
  if (!isLast || hasOwn) return null
  const required = course.level === '實戰'
  return { kind: required ? '專案成果' : '練習作品', title: course.work, required }
}

/* 長短略有差異，但全部加總等於課程總時數 */
function lessonSeconds(course) {
  const weights = Array.from({ length: course.lessonCount }, (_, i) => 16 + ((course.id * 7 + i * 13) % 9))
  const total = weights.reduce((a, b) => a + b, 0)
  return weights.map((w) => Math.round((w / total) * course.hours * 3600))
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

const cache = new Map()

/**
 * 取得課程大綱：[{ index, title, result, quiz, assignment, lessons: [{ no, label, title, seconds, duration, moduleTitle }] }]
 * no 是整門課的流水號（1 起算），也是學習紀錄用的 key。
 */
export function getCurriculum(courseId) {
  const course = getCourse(courseId)
  if (!course) return []
  if (cache.has(course.id)) return cache.get(course.id)

  const seconds = lessonSeconds(course)
  let no = 0
  const outline = parseSyllabus(course.id)
  const hasOwn = outline.some((mod) => mod.assignment)
  const modules = outline.map((mod, mi) => ({
    index: mi + 1,
    title: mod.title,
    result: mod.result,
    quiz: mod.quiz || null,
    assignment: assignmentOf(course, mod, mi === outline.length - 1, hasOwn),
    lessons: mod.lessons.map((title, li) => {
      no++
      return {
        no,
        label: `${mi + 1}-${li + 1}`,
        title,
        seconds: seconds[no - 1],
        duration: formatDuration(seconds[no - 1]),
        moduleTitle: mod.title
      }
    })
  }))
  cache.set(course.id, modules)
  return modules
}

export function getLessons(courseId) {
  return getCurriculum(courseId).flatMap((m) => m.lessons)
}

/** 課程怎麼驗收：實戰課回傳要交專案成果的單元；其他課考結業測驗，回傳 null */
export const finalWorkUnit = (courseId) => getCurriculum(courseId).find((m) => m.assignment?.required) || null
