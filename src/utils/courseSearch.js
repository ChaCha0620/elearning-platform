/** 課程搜尋、篩選與排序（純函式） */

export const priceRanges = [
  { label: '全部', min: 0, max: Infinity },
  { label: 'NT$1,000 以下', min: 0, max: 999 },
  { label: 'NT$1,000 – NT$2,500', min: 1000, max: 2500 },
  { label: 'NT$2,500 – NT$4,000', min: 2500, max: 4000 },
  { label: 'NT$4,000 以上', min: 4000, max: Infinity },
]

const ALL = '全部'

export function filterCourses(courses, { keyword = '', level = ALL, domain = ALL, price = ALL } = {}) {
  const range = priceRanges.find((r) => r.label === price) || priceRanges[0]
  const kw = keyword.trim().toLowerCase()
  return courses.filter(
    (c) =>
      (level === ALL || c.level === level) &&
      (domain === ALL || c.category === domain) &&
      c.priceValue >= range.min &&
      c.priceValue <= range.max &&
      (!kw || searchText(c).includes(kw))
  )
}

/* 標籤與框架也納入，搜尋「Pinia」「A/B」這類詞才找得到 */
function searchText(c) {
  return [c.title, c.description, c.categoryLabel, c.framework, ...(c.tags || [])].filter(Boolean).join(' ').toLowerCase()
}

/** 有診斷結果時依符合度排序，「最推薦」固定在第一個；沒有結果則維持原順序 */
export function sortByMatch(courses, items) {
  if (!items) return courses
  const match = new Map(items.map((i) => [i.courseId, i]))
  const rank = (c) => {
    const m = match.get(c.id)
    return m ? m.matchPercent + (m.isTop ? 1000 : 0) : 0
  }
  return [...courses].sort((a, b) => rank(b) - rank(a))
}

export const sortOptions = [
  { value: 'rating', label: '評分高到低' },
  { value: 'students', label: '學生數多到少' },
  { value: 'priceAsc', label: '價格低到高' },
  { value: 'priceDesc', label: '價格高到低' }
]

const sorters = {
  rating: (a, b) => b.rating - a.rating,
  students: (a, b) => b.students - a.students,
  priceAsc: (a, b) => a.priceValue - b.priceValue,
  priceDesc: (a, b) => b.priceValue - a.priceValue
}
export const sortCourses = (courses, by) => [...courses].sort(sorters[by])
