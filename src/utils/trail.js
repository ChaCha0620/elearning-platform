import { getDomain } from '../data/domains.js'

/**
 * 這個分頁走過哪些頁。「返回」就能真的回到來的地方：條件、頁碼與捲動位置都還在。
 * 直接打開網址的人沒有紀錄，由返回鈕給預設的去處。
 */
export function createTrail() {
  const pages = []
  return {
    /** position 是瀏覽紀錄的第幾筆；back 是上一筆的網址，重新整理之後只剩它還記得 */
    visit(position, path, back) {
      pages[position] = path
      if (back && !pages[position - 1]) pages[position - 1] = back
    },
    /** 往回找最近一個符合的頁；steps 是要退幾筆 */
    find(position, match) {
      for (let i = position - 1; pages[i]; i--) {
        const found = match(pages[i])
        if (found) return { ...found, steps: i - position }
      }
      return null
    }
  }
}

const trail = createTrail()
const here = (router) => router.options.history.state

export function installTrail(router) {
  router.afterEach((to, from, failure) => {
    if (!failure) trail.visit(here(router).position, to.fullPath, here(router).back)
  })
}

export const cameFrom = (router, accept) => trail.find(here(router).position, (path) => {
  const to = router.resolve(path)
  return accept(to) ? { to } : null
})

/** 返回鈕上寫的地方 */
const NAMES = { home: '首頁', courseDetail: '課程', instructors: '全部講師', instructor: '講師介紹' }
export function placeName({ name, query, meta }) {
  if (name === 'home' && query.quiz) return '測驗結果'
  if (name === 'achievements' && query.tab === 'works') return '我的作品'
  if (name === 'search') {
    if (query.q) return '搜尋結果'
    if (query.by === 'match') return '比對結果'
    if (query.by === 'gap') return '能力缺口'
    return getDomain(query.domain)?.label || meta.title
  }
  return NAMES[name] || meta.title
}
