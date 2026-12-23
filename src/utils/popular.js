import { courses } from '../data/courses.js'

/** 每個領域最多人學的入門課，依學生數排序 */
export const popularBeginnerCourses = courses.filter((c) => c.level === '基礎').sort((a, b) => b.students - a.students)
  .filter((c, i, list) => list.findIndex((x) => x.category === c.category) === i)
