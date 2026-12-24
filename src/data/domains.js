/**
 * 六個領域與各自的主題。每個主題是一條獨立的線，想學哪一塊就從哪一塊開始；
 * 堂數、時數與講師一律由課程目錄計算。either 是擇一就好的主題，ink 是放白字時用的深色。
 */
import { courses, levels } from './courses.js'

export const domainGroups = [
  {
    icon: '🛠',
    name: '工程技術',
    en: 'Engineering',
    accent: '#3672B5',
    desc: '前端框架、後端伺服器與資料科學三大方向。',
    domains: [
      {
        key: 'frontendDev',
        name: '前端開發 (Front-end)',
        label: '前端開發',
        icon: 'fa-solid fa-code',
        color: '#3672B5',
        title: '前端開發：從基礎入門\n到實戰級應用',
        desc: '把畫面變成真正能操作的網頁。React 和 Vue 各自獨立，選一個就好；會切版的人可以直接從 JavaScript 開始。',
        either: ['React', 'Vue'],
        topics: [
          { name: '網頁切版', icon: 'fa-solid fa-laptop-code', color: '#06B6D4', desc: 'HTML 語義化結構與 CSS 佈局，用 Flexbox / Grid 完成響應式網頁。', jobs: ['切版工程師', '網頁設計師'] },
          { name: 'JavaScript 與工程化', icon: 'fa-brands fa-js', color: '#0891B2', desc: 'ES6+ 語法與非同步處理，再往型別、效能與自動部署走。', jobs: ['前端工程師'] },
          { name: 'React', icon: 'fa-brands fa-react', color: '#0E7490', desc: '元件開發、狀態管理到 Next.js，做出完整的 React 應用。', jobs: ['前端工程師', '全端工程師'] },
          { name: 'Vue', icon: 'fa-brands fa-vuejs', color: '#155E75', desc: '元件開發、Pinia 到 Nuxt，做出完整的 Vue 應用。', jobs: ['前端工程師', '全端工程師'] }
        ]
      },
      {
        key: 'backendDev',
        name: '後端開發 (Back-end)',
        label: '後端開發',
        icon: 'fa-solid fa-server',
        color: '#1B3A5C',
        title: '後端開發：從伺服器基礎\n到微服務架構',
        desc: '處理使用者看不到、但少了就不能運作的部分。資料庫和 API 設計不需要先修，企劃與前端也適合。',
        topics: [
          { name: '伺服器與 API', icon: 'fa-solid fa-server', color: '#059669', desc: 'Node.js 執行環境、Express 框架與 RESTful API 設計。', jobs: ['後端工程師', '全端工程師'] },
          { name: '資料庫', icon: 'fa-solid fa-database', color: '#047857', desc: 'SQL / NoSQL 的資料建模、查詢與索引優化。', jobs: ['後端工程師', '資料工程師'] },
          { name: '部署與架構', icon: 'fa-brands fa-docker', color: '#065F46', desc: '用 Docker 容器化應用，再拆分成可以擴展的服務。', jobs: ['後端工程師', 'DevOps 工程師'] }
        ]
      },
      {
        key: 'dataScience',
        name: '資料科學 (Data Science)',
        label: '資料科學',
        icon: 'fa-solid fa-chart-line',
        color: '#2563EB',
        title: '資料科學：從數據分析\n到機器學習應用',
        desc: '用數據回答問題。只想做分析和報表，學到統計與視覺化就夠用；想做預測再往機器學習走。',
        topics: [
          { name: 'Python 與資料處理', icon: 'fa-brands fa-python', color: '#3B82F6', desc: 'Python 語法、資料清洗與整理，所有分析的起點。', jobs: ['資料分析師', '資料工程師'] },
          { name: '統計與視覺化', icon: 'fa-solid fa-chart-column', color: '#2563EB', desc: '用統計判斷，用圖表說明，再做成會自動更新的報表。', jobs: ['資料分析師', '商業分析師'] },
          { name: '機器學習', icon: 'fa-solid fa-robot', color: '#1D4ED8', desc: '迴歸、分類與神經網路，處理預測、影像與文字問題。', jobs: ['資料科學家', '機器學習工程師'] }
        ]
      }
    ]
  },
  {
    icon: '🎨',
    name: '設計創意',
    en: 'Design',
    accent: '#7C3AED',
    desc: 'UI/UX、平面設計與產品策略三大領域。',
    domains: [
      {
        key: 'uiuxDesign',
        name: 'UI/UX 設計',
        label: 'UI/UX 設計',
        icon: 'fa-solid fa-pen-ruler',
        color: '#7C3AED',
        title: 'UI/UX 設計：從用戶研究\n到產品體驗落地',
        desc: '讓產品好懂、好用。擅長溝通可以從研究開始，喜歡畫面可以從視覺或 Figma 開始。',
        topics: [
          { name: '使用者研究', icon: 'fa-solid fa-magnifying-glass', color: '#A78BFA', desc: '訪談、問卷與工作坊，找出使用者真正的問題。', jobs: ['UX 研究員', 'UX 設計師'] },
          { name: '介面與視覺', icon: 'fa-solid fa-swatchbook', color: '#8B5CF6', desc: '色彩、字體與平台規範，做出清楚又好看的介面。', jobs: ['UI 設計師', '網頁設計師'] },
          { name: 'Figma 與設計系統', icon: 'fa-brands fa-figma', color: '#7C3AED', desc: '元件、變數與設計規範，讓團隊的畫面保持一致。', jobs: ['UI 設計師', '產品設計師'] },
          { name: '架構與原型', icon: 'fa-solid fa-vial', color: '#6D28D9', desc: '整理資訊、做出可以點的原型，再找人測試。', jobs: ['UX 設計師', '產品設計師'] }
        ]
      },
      {
        key: 'graphicDesign',
        name: '平面設計 (Graphic Design)',
        label: '平面設計',
        icon: 'fa-solid fa-palette',
        color: '#EC4899',
        ink: '#BE185D',
        title: '平面設計：從排版基礎\n到品牌視覺系統',
        desc: '用畫面傳達訊息。三門基礎課都不需要先修，依照你要做的東西選：排版、向量圖或照片。',
        topics: [
          { name: '排版與字體', icon: 'fa-solid fa-compass-drafting', color: '#F472B6', desc: '構圖、網格與字體，做出好讀的版面與印刷品。', jobs: ['平面設計師', '編排設計師'] },
          { name: '繪圖與影像', icon: 'fa-solid fa-bezier-curve', color: '#EC4899', desc: 'Illustrator 向量繪製與 Photoshop 影像處理。', jobs: ['平面設計師', '社群視覺設計師'] },
          { name: '品牌識別', icon: 'fa-solid fa-copyright', color: '#BE185D', desc: '從 Logo 到完整規範，建立一致的品牌形象。', jobs: ['品牌設計師', '平面設計師'] }
        ]
      },
      {
        key: 'productStrategy',
        name: '產品策略 (Product Strategy)',
        label: '產品策略',
        icon: 'fa-solid fa-rocket',
        color: '#F59E0B',
        ink: '#B45309',
        title: '產品策略：從市場洞察\n到成長營運',
        desc: '決定做什麼、為什麼做。想帶團隊從產品管理開始，想找機會與成長從市場開始。',
        topics: [
          { name: '產品管理', icon: 'fa-solid fa-clipboard-list', color: '#F59E0B', desc: '需求、排序、敏捷流程與溝通，帶著產品往前走。', jobs: ['產品經理', '專案經理'] },
          { name: '市場與成長', icon: 'fa-solid fa-bullseye', color: '#D97706', desc: '市場研究、數據決策與成長實驗，找到產品的機會。', jobs: ['產品經理', '成長行銷'] }
        ]
      }
    ]
  }
]

export const domains = domainGroups.flatMap((g) => g.domains.map((d) => ({ ...d, group: g.name })))

/** 以分類名稱（前端開發 (Front-end)）或能力代號（frontendDev）取得領域 */
export const getDomain = (id) => domains.find((d) => d.name === id || d.key === id) || null

export const topicOf = (course) =>
  getDomain(course.category).topics.find((t) => t.name === course.topic)

export function domainStats(name) {
  const list = courses.filter((c) => c.category === name)
  return {
    count: list.length,
    hours: list.reduce((sum, c) => sum + c.hours, 0),
    instructors: new Set(list.map((c) => c.instructor)).size,
    byLevel: levels.map((l) => ({ ...l, count: list.filter((c) => c.level === l.name).length }))
  }
}
