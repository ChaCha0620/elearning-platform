/**
 * 課程目錄（全站唯一的課程資料來源）。每門課都是可以單獨選的模組，依領域放在 catalog/。
 *
 *   level     基礎／進階／實戰（見 levels）
 *   topic     主題；同一主題的課由基礎排到實戰（見 domains.js）
 *   outcomes  學完能做到什麼              work      會留下的作品
 *   suits     適合什麼樣的人              notFor    不適合誰，instead 是更適合他的課程 id
 *   requires  先修課程 id，自學過也可以    ready     修課前要會什麼
 *   tools     需要準備的軟體與設備         practice  實作占上課時間的百分比
 *
 * 其他檔案只存課程 id，不另外複製課名、價格與時數。
 */
import backend from './catalog/backend.js'
import data from './catalog/data.js'
import frontend from './catalog/frontend.js'
import graphic from './catalog/graphic.js'
import product from './catalog/product.js'
import uiux from './catalog/uiux.js'

/** 三種程度：同一套顏色與說明用在課程卡、篩選與模組地圖 */
export const levels = [
  { name: '基礎', color: '#4A7C59', tint: '#EAFAF1', desc: '建立觀念，學會基本操作' },
  { name: '進階', color: '#1B3A5C', tint: '#EEF2F7', desc: '處理工作上真正會遇到的情況' },
  { name: '實戰', color: '#B45309', tint: '#FFF7ED', desc: '從需求到成品，完成一件作品' }
]
export const levelOf = (name) => levels.find((l) => l.name === name)
export const levelRank = (name) => levels.findIndex((l) => l.name === name)

export function formatPrice(value) {
  return 'NT$' + value.toLocaleString('en-US')
}

const catalog = {
  '前端開發 (Front-end)': frontend,
  'UI/UX 設計': uiux,
  '後端開發 (Back-end)': backend,
  '資料科學 (Data Science)': data,
  '平面設計 (Graphic Design)': graphic,
  '產品策略 (Product Strategy)': product
}

export const courses = Object.entries(catalog).flatMap(([category, list]) =>
  list.map(({ photo, ...c }) => ({
    ...c,
    category,
    categoryLabel: category.replace(/\s*\(.*\)$/, ''),
    provider: '學易點 官方',
    /** 平均一章幾分鐘：決定能不能用零碎時間學 */
    lessonMinutes: Math.round((c.hours * 60) / c.lessonCount),
    price: formatPrice(c.priceValue),
    image: `https://images.unsplash.com/photo-${photo}?w=640&h=320&fit=crop&auto=format&q=80`
  }))
)

const courseById = new Map(courses.map((c) => [c.id, c]))

/** 依 id 取得課程；網址參數是字串，所以一併接受 '5' 與 5 */
export function getCourse(id) {
  return courseById.get(Number(id)) || null
}

/** 同一主題的所有課程，由基礎排到實戰 */
export const coursesInTopic = (course) =>
  courses.filter((c) => c.category === course.category && c.topic === course.topic)
