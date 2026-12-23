/**
 * 六條學習路線。堂數、時數、講師數與價格一律由課程目錄計算（getPathStats）。
 */
import { courses, formatPrice } from './courses.js'

/**
 * 六條路線：名稱、代號、圖示、顏色與介紹。全站都從這裡取，同一領域永遠同一個代號與顏色。
 * 顏色都通過對比 4.5:1（白字）與常見色覺差異的檢查，而且一定伴隨代號，不單靠顏色分辨。
 */
export const domains = [
  { label: '前端開發', code: 'F', domain: '前端開發 (Front-end)', icon: 'fa-solid fa-code', color: '#1D5FD1',
    intro: '從 HTML、CSS 與 JavaScript 開始，再學框架與 TypeScript，最後做出能上線的網站。' },
  { label: '後端開發', code: 'B', domain: '後端開發 (Back-end)', icon: 'fa-solid fa-server', color: '#0A7D4F',
    intro: '從 API 與資料庫開始，再學驗證與部署，把系統拆成容易維護、可以擴充的服務。' },
  { label: '資料科學', code: 'D', domain: '資料科學 (Data Science)', icon: 'fa-solid fa-chart-line', color: '#C2410C',
    intro: '從 Python 開始，學會整理資料、畫出圖表，再進到統計、機器學習與深度學習。' },
  { label: 'UI/UX 設計', code: 'U', domain: 'UI/UX 設計', icon: 'fa-solid fa-pen-ruler', color: '#7A3FE0',
    intro: '從使用者研究開始，學會用 Figma 設計介面、做原型測試，再建立一套設計系統。' },
  { label: '平面設計', code: 'G', domain: '平面設計 (Graphic Design)', icon: 'fa-solid fa-palette', color: '#D01F6E',
    intro: '從排版與色彩開始，學會 Illustrator 與 Photoshop，最後完成一套品牌識別。' },
  { label: '產品策略', code: 'P', domain: '產品策略 (Product Strategy)', icon: 'fa-solid fa-rocket', color: '#8A6100',
    intro: '從市場研究與需求訪談開始，學會用數據做決定、帶團隊開發，把想法做成產品。' }
]
export const getDomain = (domain) => domains.find((d) => d.domain === domain)

/* 站碼：路線代號＋在路線上的順序（基礎 → 進階 → 實戰），例如 F05 */
export const STAGES = ['基礎', '進階', '實戰']
export const lineCourses = (domain) => courses.filter((c) => c.category === domain)
  .sort((a, b) => STAGES.indexOf(a.level) - STAGES.indexOf(b.level) || a.id - b.id)
const stations = new Map(domains.flatMap((d) => lineCourses(d.domain).map((c, i) => [c.id, {
  code: d.code + String(i + 1).padStart(2, '0'), color: d.color, line: d
}])))
/** 課程的站碼與路線顏色：{ code, color, line } */
export const getStation = (courseId) => stations.get(Number(courseId))

/* 一次購買整條路徑的優惠 */
export const PATH_DISCOUNT = 0.15

export function getPathStats(domain) {
  const list = courses.filter((c) => c.category === domain)
  const total = list.reduce((sum, c) => sum + c.priceValue, 0)
  const bundleTotal = list.reduce((sum, c) => sum + pathPrice(c), 0)
  return {
    count: list.length,
    hours: list.reduce((sum, c) => sum + c.hours, 0),
    instructors: new Set(list.map((c) => c.instructor)).size,
    bundlePrice: formatPrice(bundleTotal),
    bundleSave: formatPrice(total - bundleTotal)
  }
}

export function pathPrice(course) {
  return Math.round(course.priceValue * (1 - PATH_DISCOUNT))
}
