/** 課程封面：3D 物件是透明圖（public/covers），底色由領域與程度決定，越深程度越高 */
import { getCourse, levelRank } from '../data/courses.js'
import { getDomain } from '../data/domains.js'

const TONES = ['light', 'vivid', 'deep']
/* 物件後面的大圓，讓底色有層次 */
const DISCS = ['rgb(255 255 255 / 0.5)', 'rgb(255 255 255 / 0.16)', 'rgb(255 255 255 / 0.08)']

export function artOf({ id }) {
  const course = getCourse(id)
  const { theme } = getDomain(course.category)
  const rank = levelRank(course.level)
  return { background: theme[TONES[rank]], disc: DISCS[rank], dark: rank > 0, theme }
}

export const coverUrl = (id, large = false) => `${import.meta.env.BASE_URL}covers/${id}${large ? '-l' : ''}.webp`
