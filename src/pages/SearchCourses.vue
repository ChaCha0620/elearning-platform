<script setup>
import { computed, ref, onMounted, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import Header from '../components/common/Header.vue'
import Footer from '../components/common/Footer.vue'
import SearchHero from '../components/search/SearchHero.vue'
import FilterSidebar from '../components/search/FilterSidebar.vue'
import CourseList from '../components/search/CourseList.vue'
import Pagination from '../components/search/Pagination.vue'
import EmptyState from '../components/search/EmptyState.vue'
import SearchDiagnosis from '../components/search/SearchDiagnosis.vue'
import { useCart } from '../composables/useCart.js'
import { courses as courseCatalog } from '../data/courses.js'
import { useOnboarding } from '../composables/useOnboarding.js'

const { toggleCart } = useCart()
const route = useRoute()
const { isTourActive, currentStep, nextStep, endTour } = useOnboarding()

const searchKeyword = ref('')
const selectedLevel = ref('全部')
const selectedDomain = ref('全部')
const selectedPrice = ref('全部')
const currentPage = ref(1)
const ready = ref(false)
const searchLoading = ref(false)
let searchLoadingTimer = null

/* 選定子領域欄位，null = 回到課程大廳 */
const selectedSubDomain = ref(null)

/* 智慧診斷結果 */
const diagnosisResult = ref(null)

function onDiagnosisResult(result) {
  diagnosisResult.value = result
}

function getMatchInfo(courseId) {
  if (!diagnosisResult.value || !diagnosisResult.value.items) return null
  return diagnosisResult.value.items.find(i => i.courseId === courseId) || null
}

/* 頁面載入 focus 搜尋列行為 */
onMounted(() => {
  if (route.query.q) {
    searchKeyword.value = route.query.q
  }
  if (route.query.focus) {
    nextTick(() => {
      const input = document.querySelector('header input[placeholder="搜尋課程"]')
      if (input) input.focus()
    })
  }
  nextTick(() => {
    ready.value = true
  })
})

/* 搜尋 loading 動畫 */
watch(searchKeyword, (val) => {
  if (val.trim().length > 0) {
    searchLoading.value = true
    clearTimeout(searchLoadingTimer)
    searchLoadingTimer = setTimeout(() => { searchLoading.value = false }, 600)
  } else {
    searchLoading.value = false
  }
})

const levels = ['全部', '基礎', '進階', '實戰']

const priceRanges = [
  { label: '全部', min: 0, max: Infinity },
  { label: 'NT$1,000 以下', min: 0, max: 999 },
  { label: 'NT$1,000 – NT$2,500', min: 1000, max: 2500 },
  { label: 'NT$2,500 – NT$4,000', min: 2500, max: 4000 },
  { label: 'NT$4,000 以上', min: 4000, max: Infinity },
]

const domainGroups = [
  {
    name: '工程技術',
    en: 'Engineering',
    icon: '🛠',
    items: ['前端開發 (Front-end)', '後端開發 (Back-end)', '資料科學 (Data Science)']
  },
  {
    name: '設計創意',
    en: 'Design',
    icon: '🎨',
    items: ['UI/UX 設計', '平面設計 (Graphic Design)', '產品策略 (Product Strategy)']
  }
]

/* 學習路徑資料 */
const learningPaths = {
  '前端開發 (Front-end)': {
    breadcrumb: ['工程技術', '前端開發'],
    title: '前端開發：從基礎入門\n到實戰級應用',
    description: '從零到一建立完整前端開發技能樹，涵蓋語法基礎、框架進階與真實專案實戰，幫助你循序漸進成為業界搶手的前端工程師。',
    stats: [
      { icon: '📊', label: '21 堂課程' },
      { icon: '⏱', label: '約 166 小時' },
      { icon: '👨‍🏫', label: '8 位講師' },
      { icon: '🎖', label: '官方認證' }
    ],
    bundlePrice: 'NT$43,590',
    bundleSave: '省 NT$7,700',
    bundleCount: 21,
    roadmap: [
      { stage: '階段一', title: '網頁基礎', icon: 'fa-solid fa-laptop-code', desc: '掌握 HTML 語義化結構與 CSS 佈局技巧，學會 Flexbox / Grid 完成響應式網頁切版。', skills: ['HTML/CSS 與網頁切版', 'Bootstrap 響應式佈局', 'Tailwind CSS 實用開發'], color: '#06B6D4' },
      { stage: '階段二', title: 'JavaScript 核心', icon: 'fa-brands fa-js', desc: '深入 ES6+ 語法、非同步處理與模組化開發，為框架學習打下堅實基礎。', skills: ['JavaScript 核心語法與非同步', 'React 基礎與元件開發', 'Vue 基礎與元件開發'], color: '#0891B2' },
      { stage: '階段三', title: '前端框架', icon: 'fa-solid fa-layer-group', desc: '學習 React 或 Vue 框架，掌握元件開發、狀態管理與路由配置，建構現代化 SPA 應用。', skills: ['React 狀態管理與系統架構', 'Vue 進階：Composition API 與 Pinia', 'Next.js 全端框架開發'], color: '#0E7490' },
      { stage: '階段四', title: '進階工程化', icon: 'fa-solid fa-screwdriver-wrench', desc: '學習 TypeScript 型別系統、自動化測試與效能優化，提升程式碼品質與團隊協作效率。', skills: ['TypeScript 全面入門與實戰', 'CSS 進階：動畫、變數與架構設計', '前端效能優化與部署'], color: '#155E75' },
      { stage: '階段五', title: '實戰專案', icon: 'fa-solid fa-fire', desc: '整合所學技能完成完整專案，包含 CI/CD 部署與作品集製作，具備求職即戰力。', skills: ['📦 8 個實戰專案', '🔧 全端整合與 CI/CD', '🎨 作品集與求職準備'], color: '#134E4A' }
    ]
  },
  'UI/UX 設計': {
    breadcrumb: ['設計創意', 'UI/UX 設計'],
    title: 'UI/UX 設計：從用戶研究\n到產品體驗落地',
    description: '系統化學習使用者研究、介面設計與原型測試，掌握以人為本的設計思維，打造真正好用的數位產品。',
    stats: [
      { icon: '📊', label: '21 堂課程' },
      { icon: '⏱', label: '約 135 小時' },
      { icon: '👨‍🏫', label: '10 位講師' },
      { icon: '🎖', label: '官方認證' }
    ],
    bundlePrice: 'NT$37,790',
    bundleSave: '省 NT$6,700',
    bundleCount: 21,
    roadmap: [
      { stage: '階段一', title: 'UX 研究基礎', icon: 'fa-solid fa-magnifying-glass', desc: '學習使用者訪談、問卷設計與競品分析，建立以用戶為中心的設計思維。', skills: ['UI/UX 設計基礎概論', '使用者研究方法論', 'UX 寫作與內容策略'], color: '#A78BFA' },
      { stage: '階段二', title: 'UI 設計工具', icon: 'fa-brands fa-figma', desc: '精通 Figma 操作，包含元件設計、Auto Layout 與原型互動，快速產出高保真設計稿。', skills: ['Figma 介面設計入門', '設計原則與色彩學', 'Wireframe 與資訊架構'], color: '#8B5CF6' },
      { stage: '階段三', title: '設計系統', icon: 'fa-solid fa-object-group', desc: '建立可擴展的設計系統，統一色彩、字型、元件規範，確保跨頁面一致性。', skills: ['設計系統建構與管理', '進階 Figma：變數、條件元件與團隊協作', '動態設計與微互動'], color: '#7C3AED' },
      { stage: '階段四', title: '原型測試與迭代', icon: 'fa-solid fa-vial', desc: '運用可用性測試、A/B 測試收集數據回饋，持續迭代優化產品體驗。', skills: ['互動原型與 Usability Testing', '無障礙設計 (Accessibility)', '設計思考與工作坊引導'], color: '#6D28D9' },
      { stage: '階段五', title: '實戰專案', icon: 'fa-solid fa-briefcase', desc: '從需求分析到設計交付的完整流程，製作專業作品集與 Case Study。', skills: ['📦 6 個實戰專案', '📝 Case Study 撰寫', '🎨 作品集與面試準備'], color: '#5B21B6' }
    ]
  },
  '後端開發 (Back-end)': {
    breadcrumb: ['工程技術', '後端開發'],
    title: '後端開發：從伺服器基礎\n到微服務架構',
    description: '系統化學習伺服器端開發、資料庫設計與部署流程，從 API 建構到容器化微服務，打造穩定可擴展的後端系統。',
    stats: [
      { icon: '📊', label: '9 堂課程' },
      { icon: '⏱', label: '58 小時' },
      { icon: '👨‍🏫', label: '5 位講師' },
      { icon: '🎖', label: '官方認證' }
    ],
    bundlePrice: 'NT$16,110',
    bundleSave: '省 NT$2,900',
    bundleCount: 9,
    roadmap: [
      { stage: '階段一', title: 'Node.js 基礎', icon: 'fa-solid fa-server', desc: '學習 Node.js 執行環境、Express 框架與 RESTful API 設計原則。', skills: ['Node.js 基礎與伺服器概念', 'RESTful API 設計原則', 'SQL 資料庫設計與查詢'], color: '#059669' },
      { stage: '階段二', title: '資料庫設計', icon: 'fa-solid fa-database', desc: '掌握 SQL / NoSQL 資料庫設計，學會資料建模、查詢優化與 ORM 操作。', skills: ['NoSQL 資料庫：MongoDB 實戰', '驗證與授權：JWT、OAuth 2.0'], color: '#047857' },
      { stage: '階段三', title: '容器化與部署', icon: 'fa-brands fa-docker', desc: '使用 Docker 容器化應用，搭配 CI/CD 流程實現自動化部署。', skills: ['Docker 容器化與部署流程', '實戰：全端電商 API 開發'], color: '#065F46' },
      { stage: '階段四', title: '微服務架構', icon: 'fa-solid fa-sitemap', desc: '設計微服務系統、訊息佇列與 API Gateway，打造可擴展的分散式架構。', skills: ['📦 3 個實戰專案', '🔧 微服務與分散式架構', '☁️ 雲端部署與應用監控'], color: '#064E3B' }
    ]
  },
  '資料科學 (Data Science)': {
    breadcrumb: ['工程技術', '資料科學'],
    title: '資料科學：從數據分析\n到機器學習應用',
    description: '從 Python 程式基礎到機器學習與深度學習，學會用數據說故事、驅動商業決策。',
    stats: [
      { icon: '📊', label: '9 堂課程' },
      { icon: '⏱', label: '60 小時' },
      { icon: '👨‍🏫', label: '5 位講師' },
      { icon: '🎖', label: '官方認證' }
    ],
    bundlePrice: 'NT$17,310',
    bundleSave: '省 NT$3,100',
    bundleCount: 9,
    roadmap: [
      { stage: '階段一', title: 'Python 程式基礎', icon: 'fa-brands fa-python', desc: '學習 Python 語法、資料結構與常用函式庫，建立程式設計基礎。', skills: ['Python 程式設計入門', 'Pandas 資料處理與清洗', '統計學與資料視覺化'], color: '#7C3AED' },
      { stage: '階段二', title: '數據分析與視覺化', icon: 'fa-solid fa-chart-column', desc: '使用 Pandas 與 Matplotlib 進行資料清洗、探索式分析與視覺化呈現。', skills: ['SQL 進階分析與資料倉儲', '實戰：資料儀表板與商業報表'], color: '#6D28D9' },
      { stage: '階段三', title: '統計與機器學習', icon: 'fa-solid fa-robot', desc: '掌握統計推論、迴歸分析與常用機器學習演算法，建立預測模型。', skills: ['機器學習基礎：Scikit-learn', '實戰：電商用戶行為分析'], color: '#5B21B6' },
      { stage: '階段四', title: '深度學習應用', icon: 'fa-solid fa-network-wired', desc: '學習神經網路、CNN/RNN 架構與實務應用，解決影像辨識與自然語言處理問題。', skills: ['📦 3 個實戰專案', '🧠 深度學習與 AI 應用', '📊 數據儀表板開發'], color: '#4C1D95' }
    ]
  },
  '平面設計 (Graphic Design)': {
    breadcrumb: ['設計創意', '平面設計'],
    title: '平面設計：從排版基礎\n到品牌視覺系統',
    description: '掌握排版原理、插畫繪製與品牌識別設計，運用 Adobe 工具打造專業級視覺作品。',
    stats: [
      { icon: '📊', label: '9 堂課程' },
      { icon: '⏱', label: '59 小時' },
      { icon: '👨‍🏫', label: '5 位講師' },
      { icon: '🎖', label: '官方認證' }
    ],
    bundlePrice: 'NT$15,310',
    bundleSave: '省 NT$2,700',
    bundleCount: 9,
    roadmap: [
      { stage: '階段一', title: '設計原理', icon: 'fa-solid fa-compass-drafting', desc: '學習排版、色彩學與構圖基礎，建立扎實的視覺設計素養。', skills: ['平面設計基礎與排版原理', 'Adobe Illustrator 入門', 'Adobe Photoshop 影像處理'], color: '#F472B6' },
      { stage: '階段二', title: 'Adobe 工具精通', icon: 'fa-solid fa-bezier-curve', desc: '精通 Illustrator 向量繪製與 Photoshop 影像處理，高效產出設計作品。', skills: ['字體設計與 Typography', 'InDesign 排版與印刷實務'], color: '#EC4899' },
      { stage: '階段三', title: '品牌識別設計', icon: 'fa-solid fa-copyright', desc: '從 Logo 設計到完整品牌視覺系統，學會建立一致的品牌形象。', skills: ['品牌識別設計系統', '實戰：品牌全套視覺設計'], color: '#DB2777' },
      { stage: '階段四', title: '商業實戰', icon: 'fa-solid fa-wand-magic-sparkles', desc: '完成商業海報、社群素材與品牌專案，打造專業設計作品集。', skills: ['📦 3 個實戰專案', '🎨 商業設計與社群素材', '📚 專業作品集製作'], color: '#BE185D' }
    ]
  },
  '產品策略 (Product Strategy)': {
    breadcrumb: ['設計創意', '產品策略'],
    title: '產品策略：從市場洞察\n到成長營運',
    description: '學習產品經理核心技能：市場研究、需求管理、數據決策與敏捷開發，帶領產品從 0 到 1。',
    stats: [
      { icon: '📊', label: '9 堂課程' },
      { icon: '⏱', label: '55 小時' },
      { icon: '👨‍🏫', label: '5 位講師' },
      { icon: '🎖', label: '官方認證' }
    ],
    bundlePrice: 'NT$14,810',
    bundleSave: '省 NT$2,600',
    bundleCount: 9,
    roadmap: [
      { stage: '階段一', title: 'PM 入門', icon: 'fa-solid fa-clipboard-list', desc: '認識產品經理角色與職責，學習需求訪談、PRD 撰寫與優先級排序。', skills: ['產品經理入門：角色與工作流程', '市場研究與競品分析', '需求文件與 User Story 撰寫'], color: '#FBBF24' },
      { stage: '階段二', title: '市場研究', icon: 'fa-solid fa-bullseye', desc: '掌握市場調查方法、用戶畫像與商業模式分析，發掘產品機會點。', skills: ['數據驅動產品決策', '產品成長策略與 Growth Hacking'], color: '#F59E0B' },
      { stage: '階段三', title: '敏捷開發', icon: 'fa-solid fa-arrows-rotate', desc: '實踐 Scrum / Kanban 敏捷流程，學會 Sprint 規劃、站會與回顧。', skills: ['Agile 敏捷開發與 Scrum 實踐', '實戰：從零到一打造 MVP'], color: '#D97706' },
      { stage: '階段四', title: '成長與營運', icon: 'fa-solid fa-chart-line', desc: '運用數據驅動成長策略，學習 A/B 測試、漏斗分析與用戶留存優化。', skills: ['📦 3 個實戰專案', '📈 數據驅動成長策略', '🤝 利害關係人溝通實務'], color: '#B45309' }
    ]
  }
}

/* 全部課程資料（統一由 data/courses.js 提供） */
const allCourses = ref(courseCatalog)

/* 判斷是否為搜尋模式 */
const isSearchMode = computed(() => searchKeyword.value.trim().length > 0)

/* 判斷是否進入路徑 */
const isPathMode = computed(() => selectedSubDomain.value !== null)

/* 取得學習路徑資料 */
const currentPath = computed(() => learningPaths[selectedSubDomain.value] || null)

/* 靠分類分組課程 */
const moduleGroups = computed(() => {
  if (!selectedSubDomain.value) return []
  const courses = allCourses.value.filter(c => c.category === selectedSubDomain.value)
  const groups = {}
  for (const c of courses) {
    const mod = c.module || '其他'
    if (!groups[mod]) groups[mod] = []
    groups[mod].push(c)
  }
  const order = ['基礎', '進階', '實戰']
  return order
    .filter(m => groups[m])
    .map(m => ({ name: m, courses: groups[m] }))
})

/* 解析 price 字串為數字 */
function parsePrice(str) {
  return parseInt(str.replace(/[^0-9]/g, ''), 10) || 0
}

/* 篩選/過濾邏輯 */
const filteredCourses = computed(() => {
  const range = priceRanges.find(r => r.label === selectedPrice.value) || priceRanges[0]
  return allCourses.value.filter((course) => {
    const levelMatched =
      selectedLevel.value === '全部' || course.level === selectedLevel.value

    const domainMatched = selectedDomain.value === '全部' || course.category === selectedDomain.value

    const priceVal = parsePrice(course.price)
    const priceMatched = priceVal >= range.min && priceVal <= range.max

    const keyword = searchKeyword.value.trim().toLowerCase()
    const keywordMatched =
      keyword.length === 0 ||
      course.title.toLowerCase().includes(keyword) ||
      course.description.toLowerCase().includes(keyword)

    return levelMatched && domainMatched && priceMatched && keywordMatched
  })
})

const pageSize = 6

/* 診斷結果排序（匹配度優先） */
const sortedCourses = computed(() => {
  const list = [...filteredCourses.value]
  if (diagnosisResult.value && diagnosisResult.value.items) {
    const map = new Map(diagnosisResult.value.items.map(i => [i.courseId, i]))
    list.sort((a, b) => {
      const ma = map.get(a.id)
      const mb = map.get(b.id)
      const pa = ma ? ma.matchPercent : 0
      const pb = mb ? mb.matchPercent : 0
      if (ma && ma.isTop && !(mb && mb.isTop)) return -1
      if (mb && mb.isTop && !(ma && ma.isTop)) return 1
      return pb - pa
    })
  }
  return list
})

const totalPages = computed(() => Math.max(1, Math.ceil(sortedCourses.value.length / pageSize)))

const paginatedCourses = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return sortedCourses.value.slice(start, end)
})

function updateLevel(level) {
  selectedLevel.value = level
  currentPage.value = 1
}

function updatePrice(price) {
  selectedPrice.value = price
  currentPage.value = 1
}

function updateDomain(domain) {
  selectedDomain.value = domain
  currentPage.value = 1
  /* 同步選定子領域 */
  if (domain !== '全部') {
    selectedSubDomain.value = domain
  } else {
    selectedSubDomain.value = null
  }
}

function updatePage(page) {
  currentPage.value = page
}

function toggleCourse(courseId) {
  toggleCart(courseId)
}

/* 實戰課程先修提醒 */
const prereqMap = {
  8: { label: '實戰：電商平台全端開發', prereqs: ['HTML/CSS 與網頁切版', 'JavaScript 核心語法與非同步', 'React 基礎與元件開發', 'React 狀態管理與系統架構'] },
  9: { label: '實戰：即時聊天應用 (Chat App)', prereqs: ['JavaScript 核心語法與非同步', 'React 基礎與元件開發', 'React 狀態管理與系統架構'] },
  10: { label: '實戰：專案管理工具 (Kanban)', prereqs: ['React 基礎與元件開發', 'TypeScript 全面入門與實戰', 'React 狀態管理與系統架構'] },
  17: { label: '實戰：App 重新設計專案', prereqs: ['UI/UX 設計基礎概論', 'Figma 介面設計入門', '互動原型與 Usability Testing'] },
  18: { label: '實戰：SaaS 儀表板設計', prereqs: ['UI/UX 設計基礎概論', 'Figma 介面設計入門', '設計系統建構與管理', '設計原則與色彩學'] },
  19: { label: '實戰：品牌官網與 Landing Page', prereqs: ['UI/UX 設計基礎概論', '設計原則與色彩學', 'Figma 介面設計入門'] },
  38: { label: '實戰：行動端電商 App 設計', prereqs: ['UI/UX 設計基礎概論', 'Figma 介面設計入門', '互動原型與 Usability Testing', '使用者研究方法論'] },
  39: { label: '實戰：Design Sprint 產品衝刺', prereqs: ['UI/UX 設計基礎概論', '使用者研究方法論', '設計思考與工作坊引導'] },
  40: { label: '實戰：醫療健康 App 設計', prereqs: ['UI/UX 設計基礎概論', 'Figma 介面設計入門', '無障礙設計 (Accessibility)', '互動原型與 Usability Testing'] },
  41: { label: '實戰：設計作品集與面試準備', prereqs: ['UI/UX 設計基礎概論', 'Figma 介面設計入門', '設計原則與色彩學'] },
  42: { label: '實戰：AI 驅動的 UX 設計', prereqs: ['UI/UX 設計基礎概論', 'Figma 介面設計入門', '使用者研究方法論', '互動原型與 Usability Testing'] },
  49: { label: '實戰：全端電商 API 開發', prereqs: ['Node.js 基礎與伺服器概念', 'SQL 資料庫設計與查詢', 'RESTful API 設計原則', '驗證與授權：JWT、OAuth 2.0'] },
  50: { label: '實戰：即時通知系統 (WebSocket)', prereqs: ['Node.js 基礎與伺服器概念', 'RESTful API 設計原則', 'NoSQL 資料庫：MongoDB 實戰'] },
  51: { label: '實戰：微服務架構入門', prereqs: ['Node.js 基礎與伺服器概念', 'Docker 容器化與部署流程', 'RESTful API 設計原則'] },
  58: { label: '實戰：電商用戶行為分析', prereqs: ['Python 程式設計入門', 'Pandas 資料處理與清洗', '統計學與資料視覺化'] },
  59: { label: '實戰：自然語言處理 (NLP)', prereqs: ['Python 程式設計入門', 'Pandas 資料處理與清洗', '機器學習基礎：Scikit-learn'] },
  60: { label: '實戰：資料儀表板與商業報表', prereqs: ['Python 程式設計入門', '統計學與資料視覺化', 'Pandas 資料處理與清洗'] },
  67: { label: '實戰：品牌全套視覺設計', prereqs: ['平面設計基礎與排版原理', 'Adobe Illustrator 入門', '品牌識別設計系統'] },
  68: { label: '實戰：社群行銷素材設計', prereqs: ['平面設計基礎與排版原理', 'Adobe Photoshop 影像處理', '字體設計與 Typography'] },
  69: { label: '實戰：書籍封面與雜誌編排', prereqs: ['平面設計基礎與排版原理', 'InDesign 排版與印刷實務', 'Adobe Photoshop 影像處理'] },
  76: { label: '實戰：從零到一打造 MVP', prereqs: ['產品經理入門：角色與工作流程', '市場研究與競品分析', '需求文件與 User Story 撰寫'] },
  77: { label: '實戰：SaaS 產品策略規劃', prereqs: ['產品經理入門：角色與工作流程', '數據驅動產品決策', '產品成長策略與 Growth Hacking'] },
  78: { label: '實戰：產品路線圖與利害關係人溝通', prereqs: ['產品經理入門：角色與工作流程', 'Agile 敏捷開發與 Scrum 實踐', '需求文件與 User Story 撰寫'] },
  26: { label: '實戰：社群媒體平台 (Instagram Clone)', prereqs: ['JavaScript 核心語法與非同步', 'Vue 基礎與元件開發', 'Vue 進階：Composition API 與 Pinia'] },
  27: { label: '實戰：線上學習平台 (E-Learning)', prereqs: ['Vue 基礎與元件開發', 'Tailwind CSS 實用開發', 'Vue 進階：Composition API 與 Pinia'] },
  28: { label: '實戰：部落格 CMS 系統', prereqs: ['React 基礎與元件開發', 'TypeScript 全面入門與實戰', 'Next.js 全端框架開發'] },
  29: { label: '實戰：餐廳訂位與點餐系統', prereqs: ['React 基礎與元件開發', 'Tailwind CSS 實用開發', 'React 狀態管理與系統架構'] },
  30: { label: '實戰：個人品牌作品集', prereqs: ['Vue 基礎與元件開發', 'Nuxt 3 全端框架開發', 'Tailwind CSS 實用開發'] }
}

const showPrereqModal = ref(false)
const prereqCourse = ref(null)
const prereqList = ref([])

function openPrereqModal(course) {
  prereqCourse.value = course
  const info = prereqMap[course.id]
  prereqList.value = info ? info.prereqs : []
  showPrereqModal.value = true
}

function confirmPrereqAdd() {
  if (prereqCourse.value) {
    toggleCart(prereqCourse.value.id)
  }
  showPrereqModal.value = false
  prereqCourse.value = null
}

function cancelPrereq() {
  showPrereqModal.value = false
  prereqCourse.value = null
}

function backToHall() {
  selectedSubDomain.value = null
  selectedDomain.value = '全部'
  selectedLevel.value = '全部'
  selectedPrice.value = '全部'
  searchKeyword.value = ''
  currentPage.value = 1
}

/* 課程大廳分類資料 */
const hallCategories = [
  {
    icon: '🛠',
    title: '工程技術',
    en: 'Engineering',
    gradient: 'from-[#1B3A5C] to-[#2563EB]',
    lightBg: 'bg-[#EEF2F7]',
    accent: '#3672B5',
    description: '前端框架、後端伺服器與資料科學三大方向，共 39 堂課程。',
    paths: [
      { label: '前端開發', domain: '前端開發 (Front-end)', courses: 21, hours: 166, icon: 'fa-solid fa-code', color: '#3672B5', detail: 'HTML/CSS → JavaScript → React/Vue → TypeScript → 實戰專案' },
      { label: '後端開發', domain: '後端開發 (Back-end)', courses: 9, hours: 58, icon: 'fa-solid fa-server', color: '#1B3A5C', detail: 'Node.js → SQL/NoSQL → Docker → API → 微服務' },
      { label: '資料科學', domain: '資料科學 (Data Science)', courses: 9, hours: 60, icon: 'fa-solid fa-chart-line', color: '#2563EB', detail: 'Python → Pandas → 統計 → 機器學習 → 深度學習' }
    ]
  },
  {
    icon: '🎨',
    title: '設計創意',
    en: 'Design',
    gradient: 'from-[#7C3AED] to-[#EC4899]',
    lightBg: 'bg-[#F5F0FF]',
    accent: '#7C3AED',
    description: 'UI/UX、平面設計與產品策略三大領域，共 39 堂課程。',
    paths: [
      { label: 'UI/UX 設計', domain: 'UI/UX 設計', courses: 21, hours: 135, icon: 'fa-solid fa-pen-ruler', color: '#7C3AED', detail: 'UX 研究 → Figma → 設計系統 → 原型測試 → 實戰專案' },
      { label: '平面設計', domain: '平面設計 (Graphic Design)', courses: 9, hours: 59, icon: 'fa-solid fa-palette', color: '#EC4899', detail: '排版原理 → Illustrator/Photoshop → 品牌識別設計' },
      { label: '產品策略', domain: '產品策略 (Product Strategy)', courses: 9, hours: 55, icon: 'fa-solid fa-rocket', color: '#F59E0B', detail: 'PM 入門 → 市場研究 → Agile → Growth → MVP' }
    ]
  }
]

/* 有課程的領域 */
const availableDomains = computed(() => {
  const set = new Set()
  for (const c of allCourses.value) set.add(c.category)
  return set
})

function selectPath(domain) {
  selectedSubDomain.value = domain
  selectedDomain.value = domain
  currentPage.value = 1
}

function submitSearch(value) {
  searchKeyword.value = value
  currentPage.value = 1
}

/* 引導步驟（同步診斷） */
const diagnosisQuizOpened = ref(false)

watch([() => sortedCourses.value.length, () => isTourActive.value, () => currentStep.value], ([len, active, step]) => {
  if (active && step === 1 && len >= 2) {
    nextStep()
  }
})

function onDiagClick(e) {
  if (!isTourActive.value || currentStep.value !== 3) return
  const el = e.target.closest('[class*="rounded-2xl"]')
  if (el) {
    diagnosisQuizOpened.value = true
    setTimeout(() => { nextStep() }, 600)
  }
}

function onDiagOpen() {
  diagnosisQuizOpened.value = true
  if (isTourActive.value && currentStep.value === 3) {
    nextStep()
  }
}
</script>

<template>
  <div class="min-h-screen bg-[#F8F9FA] pt-20 text-[#111111]">
    <!-- 引導步驟遮罩 -->
    <div v-if="isTourActive" class="fixed inset-0 z-40 bg-black/30 pointer-events-none"></div>

    <div :class="['relative', isTourActive && currentStep === 1 ? 'z-[45]' : '']">
      <Header :keyword="searchKeyword" @search="submitSearch" />
    </div>

    <!-- Step 1 引導：搜尋框提示 -->
    <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0" leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="isTourActive && currentStep === 1 && !isSearchMode"
        class="fixed left-1/2 top-[72px] z-50 w-[400px] -translate-x-1/2">
        <div class="relative rounded-xl bg-[#0F172A] px-5 py-4 text-white shadow-2xl">
          <div class="absolute -top-2 left-1/2 -translate-x-1/2 border-[8px] border-transparent border-b-[#0F172A]">
          </div>
          <div class="mb-1 flex items-center gap-2">
            <span
              class="flex size-5 items-center justify-center rounded-full bg-[#3672B5] text-[10px] font-bold">1</span>
            <span class="text-[13px] font-semibold text-white/60">Step 1 / 4</span>
          </div>
          <p class="text-[14px] leading-relaxed">在上方搜尋列輸入課程相關的關鍵字，例如 <span class="font-bold text-[#60A5FA]">實戰課程</span>
            或 <span class="font-bold text-[#60A5FA]">css</span>，然後按下 Enter 送出</p>
          <div class="mt-3 flex items-center justify-end gap-2">
            <button @click="endTour"
              class="rounded-lg px-3 py-1.5 text-[12px] text-white/50 transition-colors hover:bg-white/10 hover:text-white/80">跳過引導</button>
          </div>
        </div>
      </div>
    </Transition>

    <FilterSidebar :levels="levels" :selected-level="selectedLevel" :domain-groups="domainGroups"
      :selected-domain="selectedDomain" :show-level-filter="isSearchMode" :available-domains="availableDomains"
      :price-ranges="priceRanges" :selected-price="selectedPrice" :show-price-filter="isSearchMode"
      @update:selected-level="updateLevel" @update:selected-domain="updateDomain"
      @update:selected-price="updatePrice" />

    <main
      :class="['ml-[260px] transition-all duration-700 ease-out', ready ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6']">
      <section class="w-full rounded-xl bg-[#F8F9FA] px-4 py-5 md:px-8 lg:px-12">
        <div class="mx-auto w-full max-w-[1000px] space-y-5">

          <!-- =============== 搜尋模式 =============== -->
          <template v-if="isSearchMode">
            <SearchHero :keyword="searchKeyword" :total-count="sortedCourses.length" @back="backToHall" />

            <!-- 智慧診斷區塊 / 引導 -->
            <div :class="['relative', isTourActive && (currentStep === 2 || currentStep === 3) ? 'z-[45]' : '']"
              @click.capture="onDiagClick">
              <SearchDiagnosis v-if="sortedCourses.length >= 2" :keyword="searchKeyword" :courses="filteredCourses"
                @result="onDiagnosisResult" />

              <!-- Step 2 引導：診斷區塊說明 -->
              <Transition enter-active-class="transition duration-300 ease-out"
                enter-from-class="opacity-0 translate-y-2" enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-200 ease-in" leave-from-class="opacity-100"
                leave-to-class="opacity-0">
                <div v-if="isTourActive && currentStep === 2"
                  class="absolute -top-2 left-1/2 z-50 w-[380px] -translate-x-1/2 -translate-y-full">
                  <div class="relative rounded-xl bg-[#0F172A] px-5 py-4 text-white shadow-2xl">
                    <div class="mb-1 flex items-center gap-2">
                      <span
                        class="flex size-5 items-center justify-center rounded-full bg-[#3672B5] text-[10px] font-bold">2</span>
                      <span class="text-[13px] font-semibold text-white/60">Step 2 / 4</span>
                    </div>
                    <p class="text-[14px] leading-relaxed">這個區塊會自動出現<span
                        class="font-bold text-[#60A5FA]">學習診斷</span>工具，幫你分析搜尋結果中的課程，有多少符合你的需求</p>
                    <div class="mt-3 flex items-center justify-end gap-2">
                      <button @click="endTour"
                        class="rounded-lg px-3 py-1.5 text-[12px] text-white/50 transition-colors hover:bg-white/10 hover:text-white/80">跳過引導</button>
                      <button @click="nextStep"
                        class="rounded-lg bg-[#3672B5] px-4 py-1.5 text-[12px] font-semibold transition-colors hover:bg-[#2d5f97]">下一步引導</button>
                    </div>
                    <div
                      class="absolute -bottom-2 left-1/2 -translate-x-1/2 border-[8px] border-transparent border-t-[#0F172A]">
                    </div>
                  </div>
                </div>
              </Transition>

              <!-- Step 3 引導：智慧診斷按鈕 -->
              <Transition enter-active-class="transition duration-300 ease-out"
                enter-from-class="opacity-0 translate-y-2" enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-200 ease-in" leave-from-class="opacity-100"
                leave-to-class="opacity-0">
                <div v-if="isTourActive && currentStep === 3"
                  class="absolute -bottom-2 right-8 z-50 w-[340px] translate-y-full">
                  <div class="relative rounded-xl bg-[#0F172A] px-5 py-4 text-white shadow-2xl">
                    <div class="absolute -top-2 right-12 border-[8px] border-transparent border-b-[#0F172A]"></div>
                    <div class="mb-1 flex items-center gap-2">
                      <span
                        class="flex size-5 items-center justify-center rounded-full bg-[#3672B5] text-[10px] font-bold">3</span>
                      <span class="text-[13px] font-semibold text-white/60">Step 3 / 4</span>
                    </div>
                    <p class="text-[14px] leading-relaxed">現在點擊<span
                        class="font-bold text-[#60A5FA]">智慧診斷</span>按鈕，開始你的個人化學習之旅！</p>
                    <div class="mt-3 flex items-center justify-end gap-2">
                      <button @click="endTour"
                        class="rounded-lg px-3 py-1.5 text-[12px] text-white/50 transition-colors hover:bg-white/10 hover:text-white/80">跳過引導</button>
                    </div>
                  </div>
                </div>
              </Transition>
            </div>

            <EmptyState v-if="!searchLoading && paginatedCourses.length === 0" />

            <!-- Search loading animation -->
            <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0 scale-95"
              enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-200 ease-in"
              leave-from-class="opacity-100 scale-100" leave-to-class="opacity-0 scale-95">
              <div v-if="searchLoading" class="flex flex-col items-center justify-center gap-4 py-16">
                <div class="relative size-12">
                  <div class="absolute inset-0 rounded-full border-[3px] border-[#E5E7EB]"></div>
                  <div class="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#3672B5]"></div>
                </div>
                <div class="text-center">
                  <p class="text-sm font-semibold text-[#333]">搜尋中</p>
                  <p class="mt-1 text-xs text-[#999]">正在為你篩選最合適的課程...</p>
                </div>
              </div>
            </Transition>

            <template v-if="!searchLoading">
              <CourseList v-if="paginatedCourses.length > 0" :courses="paginatedCourses" :match-results="diagnosisResult" @toggle="toggleCourse"
                @prereq="openPrereqModal" />
              <Pagination :current-page="currentPage" :total-pages="totalPages" @update:current-page="updatePage" />
            </template>
          </template>

          <!-- =============== 學習路徑模式（選定領域） =============== -->
          <template v-else-if="isPathMode && currentPath">
            <!-- Back -->
            <button type="button"
              class="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-[13px] py-[6px] text-xs font-medium text-[#666] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F8F9FA] hover:shadow-sm active:translate-y-0"
              @click="backToHall">
              <i class="fa-solid fa-chevron-left text-[14px]"></i>
              返回課程大廳
            </button>

            <!-- Breadcrumb -->
            <nav class="flex items-center gap-1.5 text-sm text-[#999]">
              <span v-for="(crumb, i) in currentPath.breadcrumb" :key="i" class="flex items-center gap-1.5">
                <span :class="i === currentPath.breadcrumb.length - 1 ? 'font-bold text-[#111]' : ''">{{ crumb }}</span>
                <span v-if="i < currentPath.breadcrumb.length - 1" class="text-[#CCC]">›</span>
              </span>
            </nav>

            <!-- Path Hero -->
            <div class="space-y-5">
              <h1 class="whitespace-pre-line text-[32px] font-black leading-[42px] tracking-[-0.64px] text-[#111]">{{
                currentPath.title }}</h1>
              <p class="max-w-[600px] text-sm leading-[21px] text-[#555]">{{ currentPath.description }}</p>
              <div class="flex items-center gap-6">
                <span v-for="stat in currentPath.stats" :key="stat.label"
                  class="flex items-center gap-1.5 text-sm text-[#555]">
                  <span>{{ stat.icon }}</span>
                  <span>{{ stat.label }}</span>
                </span>
              </div>
            </div>

            <!-- Bundle pricing card -->
            <div class="rounded-xl border border-[#E4E6EA] bg-white p-7">
              <p class="text-xs font-medium text-[#888]">完整學習路徑</p>
              <div class="mt-2 flex items-baseline gap-2">
                <span class="text-[40px] font-black leading-[1] tracking-[-1px] text-[#111]">{{ currentPath.bundlePrice
                }}</span>
              </div>
              <p class="mt-1 text-xs text-[#999]">含 {{ currentPath.bundleCount }} 堂 · {{ currentPath.bundleSave }}
              </p>
              <button
                class="mt-5 w-full max-w-[280px] rounded-lg bg-[#1B3A5C] py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#17314d] hover:shadow-lg active:translate-y-0">
                開始完整旅程 →
              </button>
              <p class="mt-2 text-xs text-[#999]">支持分期付款與退費保障</p>
            </div>

            <!-- 學習路線介紹 -->
            <div v-if="currentPath.roadmap" class="rounded-2xl border border-[#E4E6EA] bg-white p-7">
              <div class="mb-6 flex items-center justify-between">
                <div>
                  <h2 class="text-lg font-bold text-[#111]">學習路線介紹</h2>
                  <p class="mt-1 text-sm text-[#777]">跟著系統化的階段規劃，循序漸進達成學習目標</p>
                </div>
                <span class="rounded-full bg-[#EEF2F7] px-3 py-1 text-xs font-semibold text-[#3672B5]">
                  共 {{ currentPath.roadmap.length }} 個階段
                </span>
              </div>

              <div class="relative">
                <!-- 連接線 -->
                <div class="absolute left-[19px] top-5 bottom-5 w-0.5 rounded-full bg-gradient-to-b from-[#E4E6EA] to-[#E4E6EA]/30"></div>

                <div v-for="(step, idx) in currentPath.roadmap" :key="idx" class="relative flex gap-5 pb-7 last:pb-0">
                  <!-- 節點圖示 -->
                  <div class="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
                    :style="{ backgroundColor: step.color }">
                    <i :class="step.icon" class="text-sm"></i>
                  </div>
                  <!-- 內容 -->
                  <div class="flex-1 rounded-xl border border-[#E4E6EA] bg-[#FAFBFC] p-5 transition-all duration-200 hover:border-transparent hover:shadow-md"
                    :style="{ '--hover-border': step.color + '50' }">
                    <div class="flex items-center gap-2.5">
                      <span class="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white"
                        :style="{ backgroundColor: step.color }">{{ step.stage }}</span>
                      <h3 class="text-[15px] font-bold text-[#111]">{{ step.title }}</h3>
                    </div>
                    <p class="mt-2 text-[13px] leading-[21px] text-[#666]">{{ step.desc }}</p>
                    <div class="mt-3 flex flex-wrap gap-1.5">
                      <span v-for="skill in step.skills" :key="skill"
                        class="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                        :style="{ color: step.color, borderColor: step.color + '30', backgroundColor: step.color + '08' }">
                        {{ skill }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Module groups -->
            <div v-for="group in moduleGroups" :key="group.name" class="space-y-4">
              <div class="flex items-center gap-3">
                <h2 class="text-lg font-bold text-[#111]">{{ group.name }}課程</h2>
                <span class="rounded-md bg-[#EEF2F7] px-2 py-0.5 text-xs font-medium text-[#3672B5]">{{
                  group.courses.length }} 堂</span>
              </div>
              <CourseList :courses="group.courses" @toggle="toggleCourse" @prereq="openPrereqModal" />
            </div>
          </template>

          <!-- =============== 課程大廳（預設首頁） =============== -->
          <template v-else>
            <!-- Hall hero -->
            <section class="relative overflow-hidden rounded-2xl border border-[#E4E6EA] bg-white px-8 py-10">
              <div class="space-y-3">
                <span class="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F7] px-3 py-1 text-xs font-medium text-[#3672B5]">
                  <i class="fa-solid fa-compass text-[10px]"></i>
                  課程大廳
                </span>
                <h1 class="text-[28px] font-black leading-[38px] tracking-[-0.56px] text-[#111]">找到你的學習路徑</h1>
                <p class="max-w-[480px] text-sm leading-[22px] text-[#777]">
                  系統化路徑分類，從基礎到實戰循序漸進，找到最適合自己的學習旅程。
                </p>
              </div>
              <!-- Stats row -->
              <div class="mt-6 flex items-center gap-8">
                <div class="flex items-center gap-2">
                  <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i class="fa-solid fa-book"></i></span>
                  <div>
                    <p class="text-lg font-bold leading-none text-[#111]">78</p>
                    <p class="text-[11px] text-[#999]">堂課程</p>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i class="fa-solid fa-clock"></i></span>
                  <div>
                    <p class="text-lg font-bold leading-none text-[#111]">533</p>
                    <p class="text-[11px] text-[#999]">小時內容</p>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span class="flex size-8 items-center justify-center rounded-lg bg-[#EEF2F7] text-xs text-[#3672B5]"><i class="fa-solid fa-road"></i></span>
                  <div>
                    <p class="text-lg font-bold leading-none text-[#111]">6</p>
                    <p class="text-[11px] text-[#999]">條學習路徑</p>
                  </div>
                </div>
              </div>
            </section>

            <!-- 學習路徑說明 -->
            <section class="grid grid-cols-3 gap-4">
              <div class="flex items-start gap-3 rounded-xl border border-[#E4E6EA] bg-white p-5">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] text-sm text-[#3672B5]"><i class="fa-solid fa-layer-group"></i></span>
                <div>
                  <h3 class="text-[13px] font-bold text-[#111]">系統化路徑</h3>
                  <p class="mt-1 text-[12px] leading-[17px] text-[#888]">基礎→進階→實戰三階段循序漸進</p>
                </div>
              </div>
              <div class="flex items-start gap-3 rounded-xl border border-[#E4E6EA] bg-white p-5">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] text-sm text-[#3672B5]"><i class="fa-solid fa-certificate"></i></span>
                <div>
                  <h3 class="text-[13px] font-bold text-[#111]">官方認證</h3>
                  <p class="mt-1 text-[12px] leading-[17px] text-[#888]">完成路徑可獲得專業認證徽章</p>
                </div>
              </div>
              <div class="flex items-start gap-3 rounded-xl border border-[#E4E6EA] bg-white p-5">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] text-sm text-[#3672B5]"><i class="fa-solid fa-tags"></i></span>
                <div>
                  <h3 class="text-[13px] font-bold text-[#111]">組合優惠</h3>
                  <p class="mt-1 text-[12px] leading-[17px] text-[#888]">購買完整路徑享特別折扣</p>
                </div>
              </div>
            </section>

            <!-- Domain groups -->
            <div v-for="cat in hallCategories" :key="cat.title" class="space-y-5">
              <!-- Category header card -->
              <div class="flex items-center gap-4 rounded-xl border border-[#E4E6EA] bg-white px-6 py-4">
                <span class="flex size-10 items-center justify-center rounded-xl text-lg" :class="cat.lightBg">
                  {{ cat.icon }}
                </span>
                <div class="flex-1">
                  <div class="flex items-baseline gap-2">
                    <h2 class="text-lg font-bold text-[#111]">{{ cat.title }}</h2>
                    <span class="text-xs font-medium text-[#BBB]">{{ cat.en }}</span>
                  </div>
                  <p class="mt-0.5 text-xs text-[#888]">{{ cat.description }}</p>
                </div>
              </div>

              <!-- Path cards -->
              <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <button v-for="p in cat.paths" :key="p.label"
                  class="group relative flex flex-col rounded-xl border border-[#E4E6EA] bg-white text-left transition-all duration-200"
                  :class="p.courses > 0 ? 'hover:-translate-y-1 hover:shadow-lg hover:border-transparent cursor-pointer' : 'cursor-default'"
                  @click="p.courses > 0 && selectPath(p.domain)">
                  <!-- Color top bar -->
                  <div class="h-1 rounded-t-xl" :style="{ background: p.color }"></div>
                  <div class="flex flex-1 flex-col gap-4 p-5">
                    <!-- Icon + title -->
                    <div class="flex items-center gap-3">
                      <span class="flex size-10 items-center justify-center rounded-xl text-white" :style="{ background: p.color }">
                        <i :class="p.icon" class="text-[14px]"></i>
                      </span>
                      <h3 class="text-[15px] font-bold text-[#111]">{{ p.label }}</h3>
                    </div>
                    <!-- Detail -->
                    <p v-if="p.detail" class="text-xs leading-[18px] text-[#777]">{{ p.detail }}</p>
                    <!-- Stats chips -->
                    <div class="flex items-center gap-2">
                      <span class="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2 py-1 text-[11px] font-medium text-[#555]">
                        <i class="fa-solid fa-book-open text-[9px] text-[#999]"></i>
                        {{ p.courses }} 堂
                      </span>
                      <span class="inline-flex items-center gap-1 rounded-md bg-[#F3F4F6] px-2 py-1 text-[11px] font-medium text-[#555]">
                        <i class="fa-regular fa-clock text-[9px] text-[#999]"></i>
                        {{ p.hours }} hr
                      </span>
                    </div>
                    <!-- CTA -->
                    <span class="mt-auto inline-flex items-center gap-1 text-xs font-semibold transition-colors group-hover:gap-2" :style="{ color: p.color }">
                      查看學習路徑
                      <i class="fa-solid fa-arrow-right text-[10px] transition-transform duration-200 group-hover:translate-x-0.5"></i>
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </template>

        </div>
      </section>
    </main>

    <div class="ml-[260px]">
      <Footer />
    </div>
  </div>

  <!-- Step 4 引導：智慧診斷結果 -->
  <Teleport to="body">
    <Transition enter-active-class="transition duration-300 ease-out" enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100" leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="isTourActive && currentStep === 4" class="fixed bottom-6 left-6 z-[60] w-[380px]">
        <div class="relative rounded-xl bg-[#0F172A] px-5 py-4 text-white shadow-2xl ring-1 ring-white/10">
          <div class="mb-1 flex items-center gap-2">
            <span
              class="flex size-5 items-center justify-center rounded-full bg-[#10B981] text-[10px] font-bold">4</span>
            <span class="text-[13px] font-semibold text-white/60">Step 4 / 4 — 最後一步</span>
          </div>
          <p class="text-[14px] leading-relaxed">智慧診斷會幫你從搜尋結果中挑出<span
              class="font-bold text-[#60A5FA]">最適合你的課程</span>，並提供系統化的學習建議和路徑規劃</p>
          <p class="mt-1.5 text-[12px] text-white/40">你隨時可以重新搜尋，系統會根據新的關鍵字重新分析</p>
          <div class="mt-3 flex items-center justify-end">
            <button @click="endTour"
              class="rounded-lg bg-[#10B981] px-4 py-1.5 text-[12px] font-semibold transition-colors hover:bg-[#059669]">知道了！開始探索</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- 先修課程提醒 Modal -->
  <Teleport to="body">
    <div v-if="showPrereqModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      @click.self="cancelPrereq">
      <div class="relative w-full max-w-[440px] rounded-2xl bg-white p-8 shadow-2xl">
        <!-- Close -->
        <button
          class="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full text-[#999] transition-colors hover:bg-[#F3F4F6] hover:text-[#333]"
          @click="cancelPrereq">
          <i class="fa-solid fa-xmark text-[20px]"></i>
        </button>

        <!-- Icon -->
        <div class="mb-4 flex size-12 items-center justify-center rounded-xl bg-[#FFF3E0]">
          <span class="text-xl">⚠</span>
        </div>

        <h2 class="text-lg font-bold text-[#111]">先修課程提醒</h2>
        <p class="mt-2 text-sm leading-relaxed text-[#555]">
          <span class="font-semibold text-[#1B3A5C]">{{ prereqCourse?.title }}</span>
          是進階程度的實戰課程，建議你先完成以下課程，以獲得最佳學習效果
        </p>

        <!-- Prereq list -->
        <ul class="mt-4 space-y-2">
          <li v-for="(name, i) in prereqList" :key="i"
            class="flex items-center gap-3 rounded-lg bg-[#F8F9FA] px-4 py-3">
            <span
              class="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#3672B5]/10 text-xs font-bold text-[#3672B5]">{{
                i + 1 }}</span>
            <span class="text-sm text-[#333]">{{ name }}</span>
          </li>
        </ul>

        <!-- Actions -->
        <div class="mt-6 flex gap-3">
          <button
            class="flex-1 rounded-lg border border-[#E4E6EA] bg-white py-2.5 text-sm font-semibold text-[#555] transition-colors hover:bg-[#F3F4F6]"
            @click="cancelPrereq">
            取消
          </button>
          <button
            class="flex-1 rounded-lg bg-[#1B3A5C] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#17314d]"
            @click="confirmPrereqAdd">
            知道了，仍然加入
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
