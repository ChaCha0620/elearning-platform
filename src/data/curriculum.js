/**
 * 課程大綱（課程內容頁、播放頁、課表共用）
 *
 * moduleTitles 決定每門課有哪些單元；章節數與總時數以 courses.js 為準，
 * 平均分配到各單元。authoredLessons 有寫的課程用真實章節名稱，
 * 其餘課程由「單元名稱 + 章節型態」組成，之後補上正式大綱即可取代。
 */
import { getCourse } from './courses.js'

const moduleTitles = {
  1: ['HTML 語義化結構', 'CSS 選擇器與盒模型', 'Flexbox 佈局', 'Grid 佈局', '完整頁面切版'],
  2: ['變數、型別與流程控制', '函式與作用域', '閉包與物件', '非同步程式設計', '模組化開發'],
  3: ['JSX 語法', '元件與 Props', 'State 與事件', '生命週期與 useEffect', '小型專案整合'],
  4: ['CSS 自訂屬性', '過場與關鍵影格動畫', 'BEM 命名與架構', 'Utility-first 實踐'],
  6: ['效能指標與 Lighthouse', 'Webpack 與 Vite 打包', '載入優化', 'CI/CD 自動化部署'],
  7: ['型別系統基礎', '介面與型別別名', '泛型', '進階型別', 'React / Vue 整合'],
  8: ['專案規劃與架構', '商品展示', '購物車', '結帳流程', '後台管理'],
  9: ['WebSocket 基礎', '聊天室介面', '即時訊息收發', '訊息通知', '讀取狀態'],
  10: ['看板資料模型', '拖曳互動', '即時協作', '權限控制', '部署與優化'],
  11: ['認識 UI 與 UX', '使用者研究入門', '設計原則', 'Figma 入門'],
  12: ['Figma 介面與工具', 'Auto Layout', '元件與變體', '設計規範'],
  13: ['視覺層級', '字體搭配', '色彩心理學', '介面應用'],
  14: ['互動流程規劃', 'Figma Prototype', '易用性測試規劃', '測試執行與分析'],
  15: ['設計系統概念', 'Design Token', '元件庫規範', '跨團隊協作'],
  16: ['Figma Variables', '條件元件與 Boolean Props', '分支管理', '開發交付'],
  17: ['用戶訪談', '競品分析', '資訊架構重整', '高保真原型', '成果發表'],
  18: ['儀表板需求分析', '資料視覺化', '表格與篩選器', '管理後台整合'],
  19: ['品牌策略', '頁面架構與文案', '視覺設計', '轉換率優化'],
  20: ['Template 語法', '響應式系統', '元件與 Props / Emit', '生命週期', '小型專案整合'],
  21: ['Utility-first 思維', '響應式設計', '自訂主題', '元件模式'],
  22: ['Grid System', '預製元件', 'Sass 變數客製', 'RWD 實作'],
  23: ['Composition API', 'Composables 模式', 'Pinia 狀態管理', 'Vue Router 進階', '效能調校'],
  24: ['App Router', 'SSR 與 SSG', 'API Routes', '全端部署'],
  25: ['Nuxt 3 專案結構', 'Auto Import', 'Server API 與 Nitro', 'SSR / ISR 渲染策略'],
  26: ['專案架構', '圖片動態牆', '按讚與留言', '追蹤系統', '即時通知'],
  27: ['專案架構', '課程購買流程', '影片播放器', '學習進度追蹤', '智慧排程'],
  28: ['Markdown 內容系統', '文章與分類頁', 'SEO 優化', 'ISR 更新策略', '後台管理'],
  29: ['行動優先 UI', '地圖整合', '即時訂位', '點餐與訂單管理'],
  30: ['作品集內容規劃', '動態作品展示', '暗色模式', 'SEO 與上線'],
  31: ['UX 寫作原則', '按鈕與表單文案', '錯誤訊息與空狀態', '內容策略'],
  32: ['研究方法總覽', '深度訪談', '問卷設計', '人物誌與旅程地圖'],
  33: ['資訊架構基礎', 'Sitemap', '低保真線框圖', '導航邏輯'],
  34: ['動態設計原則', 'Smart Animate', 'After Effects 基礎', '微互動設計'],
  35: ['WCAG 標準', '色彩對比', '螢幕閱讀器測試', '包容性設計'],
  36: ['同理與定義', '發想', '原型與測試', '工作坊引導'],
  37: ['iOS 設計規範', 'Material Design', '跨平台適配', '平台專屬元件'],
  38: ['競品拆解', '購物流程設計', '視覺設計', '高保真原型'],
  39: ['理解與發散', '決策', '原型製作', '用戶驗證'],
  40: ['醫療 UX 挑戰', '無障礙設計', '信任感設計', '複雜表單流程'],
  41: ['作品集定位', 'Case Study 撰寫', '簡報呈現', '白板挑戰'],
  42: ['AI 設計工具', '自動生成 UI', '用戶行為分析', 'A/B 測試'],
  43: ['HTTP 協定', 'Node.js 執行環境', '路由處理', 'Express 入門'],
  44: ['資料表設計', '查詢與 JOIN', '索引', '效能優化'],
  45: ['資源命名', 'HTTP 方法與狀態碼', 'API 版本管理'],
  46: ['Session 管理', 'JWT 機制', 'OAuth 2.0 流程', '第三方登入整合'],
  47: ['容器概念', 'Dockerfile 撰寫', 'Docker Compose', 'CI/CD 流水線'],
  48: ['文件模型', '聚合管道', '索引策略', 'Mongoose 整合'],
  49: ['API 架構設計', '商品管理', '購物車與訂單', '金流串接', '測試與部署'],
  50: ['Socket.io 基礎', '即時推播', '聊天室', '上線狀態管理'],
  51: ['服務拆分', 'Docker 編排', 'Message Queue', 'API Gateway'],
  52: ['變數與資料型別', '條件與迴圈', '函式', '模組與檔案'],
  53: ['描述統計', '機率分佈', 'Matplotlib', 'Seaborn'],
  54: ['DataFrame 操作', '缺失值處理', '資料合併', '樞紐分析表'],
  55: ['機器學習流程', '迴歸', '分類', '聚類與模型評估'],
  56: ['神經網路架構', 'CNN', 'RNN', '模型訓練調參'],
  57: ['視窗函數', 'CTE', 'ETL 流程', '維度建模'],
  58: ['資料清洗', '探索性分析', 'RFM 模型', '購買預測'],
  59: ['文本前處理', '詞向量', '情感分析', '聊天機器人'],
  60: ['Streamlit 基礎', 'Plotly 圖表', 'KPI 追蹤', '自動化週報'],
  61: ['構圖法則', '網格系統', '版面配置', '排版實作'],
  62: ['向量繪圖', '路徑編輯', '形狀建構', 'Logo 設計'],
  63: ['圖層', '遮罩', '色彩校正', '照片合成'],
  64: ['字型分類', '字距調整', '字體配對', '品牌字體策略'],
  65: ['品牌定位', 'Logo 設計', '色彩與輔助圖形', 'VI 應用延伸'],
  66: ['主版頁面', '段落樣式', '出血設定', '印前輸出'],
  67: ['品牌定位', 'Logo 設計', '名片與信封', '社群素材', '品牌手冊'],
  68: ['社群視覺策略', 'Instagram 素材', 'YouTube 縮圖', '批量製作'],
  69: ['概念發想', '封面設計', '內頁編排', '完稿輸出'],
  70: ['PM 的角色與職責', '跨部門協作', '產品生命週期', '產品路線圖'],
  71: ['市場規模估算', 'SWOT 分析', '競品功能矩陣'],
  72: ['PRD 撰寫', '使用者故事', '驗收標準與 Jira'],
  73: ['指標設計', 'A/B 測試', '漏斗與留存分析', 'GA4 實務'],
  74: ['AARRR 模型', '病毒迴圈', '推薦系統', '付費轉換'],
  75: ['敏捷思維', 'Sprint 規劃', 'Daily 與回顧會議', '敏捷看板'],
  76: ['驗證假說', '快速原型', '用戶測試', '迭代', '上線'],
  77: ['定價模型', 'Onboarding 流程', 'Churn 分析', '訂閱制營運'],
  78: ['優先級排序', '路線圖工具', '利害關係人溝通', '跨部門簡報']
}

const authoredLessons = {
  5: [
    {
      title: '基礎概念複習',
      lessons: ['React 渲染機制回顧', 'Hooks 使用規則', 'Props vs State 深入比較', '元件生命週期與 Hooks', '自訂 Hook 初探'],
      quiz: { title: 'Hooks 基礎', count: 5 }
    },
    {
      title: 'Context API 實戰',
      lessons: ['Context 的設計哲學', 'useContext 深度整合', 'Context 效能最佳化', '效能優化：memo 與 useMemo', '多層 Context 架構設計'],
      assignment: '重構購物車狀態'
    },
    {
      title: 'Redux Toolkit 實戰',
      lessons: ['Redux Toolkit 快速入門', 'Store 與 Slice 設計', 'createSlice 與非同步 Thunk', 'Selector 與記憶化', 'RTK Query 資料快取', 'Redux DevTools 除錯'],
      assignment: 'todo app 狀態重構'
    },
    {
      title: 'Zustand 輕量狀態',
      lessons: ['Zustand 入門', 'Store 切片與組合', 'Middleware：persist 與 devtools', '搭配 Immer 更新巢狀狀態', '與 Context 的取捨', '從 Redux 遷移']
    },
    {
      title: '大型架構設計',
      lessons: ['伺服器狀態與客戶端狀態', '功能模組化資料夾結構', '元件庫與領域邏輯分離', '錯誤邊界與 Suspense', '測試狀態邏輯', '總整理：架構決策清單']
    }
  ]
}

/* 依單元內章節數挑選的章節型態 */
const lessonPatterns = [
  '核心概念',
  '基本操作示範',
  '常見寫法比較',
  '實作練習',
  '錯誤排除',
  '進階技巧',
  '延伸案例',
  '單元總結'
]

function pickPatterns(count) {
  if (count >= lessonPatterns.length) {
    return Array.from({ length: count }, (_, i) => lessonPatterns[i] || `補充案例 ${i - lessonPatterns.length + 1}`)
  }
  return lessonPatterns.slice(0, count)
}

function buildOutline(course) {
  if (authoredLessons[course.id]) return authoredLessons[course.id]
  const titles = moduleTitles[course.id]
  const base = Math.floor(course.lessonCount / titles.length)
  const extra = course.lessonCount % titles.length
  return titles.map((title, i) => ({
    title,
    lessons: pickPatterns(base + (i < extra ? 1 : 0)).map((p) => `${title}：${p}`)
  }))
}

/*
 * 單元的作業 { kind, title, required }
 * 每門課的最後一個單元都留下一件作品：實戰課用它驗收（required），其他課想放進作品集再交。
 * 已經有作業的課（authoredLessons）以作業當作品。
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
 * 取得課程大綱：[{ index, title, quiz, assignment, lessons: [{ no, label, title, seconds, duration, moduleTitle }] }]
 * no 是整門課的流水號（1 起算），也是學習紀錄用的 key。
 */
export function getCurriculum(courseId) {
  const course = getCourse(courseId)
  if (!course) return []
  if (cache.has(course.id)) return cache.get(course.id)

  const seconds = lessonSeconds(course)
  let no = 0
  const outline = buildOutline(course)
  const hasOwn = outline.some((mod) => mod.assignment)
  const modules = outline.map((mod, mi) => ({
    index: mi + 1,
    title: mod.title,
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
