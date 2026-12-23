/** 「實戰」關鍵字的職涯診斷題目；keywords 用來比對課程內容 */
export const careerFields = [
  { value: 'frontend', label: '前端開發', icon: '💻', categories: ['前端開發 (Front-end)'], keywords: ['前端', 'front-end', 'html', 'css', 'javascript', 'react', 'vue'] },
  { value: 'backend', label: '後端開發', icon: '🖥️', categories: ['後端開發 (Back-end)'], keywords: ['後端', 'back-end', 'node', 'express', 'api'] },
  { value: 'fullstack', label: '全端開發', icon: '🔗', categories: ['前端開發 (Front-end)', '後端開發 (Back-end)'], keywords: ['全端', '前端', '後端', 'react', 'vue', 'node', 'next', 'nuxt'] },
  { value: 'uiux', label: 'UI / UX 設計', icon: '🎨', categories: ['UI/UX 設計'], keywords: ['ui', 'ux', '設計', 'figma', '原型', 'prototype'] },
  { value: 'data', label: '資料科學', icon: '📊', categories: ['資料科學 (Data Science)'], keywords: ['資料科學', 'data', 'python', '數據', '機器學習'] },
  { value: 'graphic', label: '平面設計', icon: '🖌️', categories: ['平面設計 (Graphic Design)'], keywords: ['平面設計', 'graphic', 'illustrator', 'photoshop', '品牌'] },
  { value: 'product', label: '產品管理', icon: '📋', categories: ['產品策略 (Product Strategy)'], keywords: ['產品', 'product', '策略'] }
]

export const careerTechOptions = {
  frontend: [
    { value: 'html-semantic', label: 'HTML 語意標籤與結構', keywords: ['html', '語意', '結構', 'seo'] },
    { value: 'css-layout', label: 'CSS 排版佈局（Flexbox / Grid）', keywords: ['css', '切版', '佈局', 'flexbox', 'grid', '排版'] },
    { value: 'css-animation', label: 'CSS 動畫與視覺特效', keywords: ['動畫', 'animation', 'transition', '視覺', 'gsap', 'motion'] },
    { value: 'css-framework', label: 'CSS 框架（Tailwind / Bootstrap）', keywords: ['tailwind', 'bootstrap', 'css', '響應式', 'rwd'] },
    { value: 'js-basic', label: 'JavaScript 核心語法與 ES6+', keywords: ['javascript', 'js', 'es6', '非同步', 'promise', 'async'] },
    { value: 'js-dom', label: 'DOM 操作與事件處理', keywords: ['dom', '事件', 'api', '互動', 'javascript'] },
    { value: 'vue', label: 'Vue 3 生態系（Composition API / Pinia）', keywords: ['vue', 'pinia', 'composition', '元件', '狀態'] },
    { value: 'react', label: 'React 生態系（Hooks / Redux）', keywords: ['react', 'hooks', 'redux', '元件', '狀態'] },
    { value: 'typescript', label: 'TypeScript 型別安全開發', keywords: ['typescript', 'ts', '型別', 'type'] },
    { value: 'fe-testing', label: '前端測試（Vitest / Cypress）', keywords: ['vitest', 'cypress', '測試', 'testing', 'jest'] },
    { value: 'fe-tooling', label: '建構工具與效能優化（Vite / Webpack）', keywords: ['vite', 'webpack', '效能', '打包', '優化', '部署'] }
  ],
  backend: [
    { value: 'node-basic', label: 'Node.js 基礎與模組系統', keywords: ['node', 'npm', '模組'] },
    { value: 'express', label: 'Express.js 路由與中間件', keywords: ['express', 'middleware', '路由', 'api'] },
    { value: 'db-relational', label: '關聯式資料庫（PostgreSQL / MySQL）', keywords: ['sql', 'postgresql', 'mysql', '資料庫'] },
    { value: 'db-nosql', label: 'NoSQL 資料庫（MongoDB / Firebase）', keywords: ['mongodb', 'firebase', 'supabase', 'nosql'] },
    { value: 'orm', label: 'ORM 工具（Prisma / Sequelize）', keywords: ['prisma', 'sequelize', 'orm'] },
    { value: 'api-design', label: 'RESTful API 設計與文件', keywords: ['api', 'rest', 'swagger', '文件'] },
    { value: 'auth', label: '身份驗證與授權（JWT / OAuth）', keywords: ['jwt', 'oauth', '登入', '驗證', '權限', '安全'] },
    { value: 'serverless', label: '雲端服務與 Serverless', keywords: ['aws', 'gcp', 'serverless', 'vercel', 'cloud'] }
  ],
  fullstack: [
    { value: 'html-css', label: 'HTML / CSS 切版基礎', keywords: ['html', 'css', '切版'] },
    { value: 'js-core', label: 'JavaScript 核心觀念', keywords: ['javascript', 'js', 'es6'] },
    { value: 'vue-fullstack', label: 'Vue 前端框架', keywords: ['vue', '元件', '狀態'] },
    { value: 'react-fullstack', label: 'React 前端框架', keywords: ['react', 'hooks', '元件'] },
    { value: 'backend-api', label: '後端 API 開發（Express / Fastify）', keywords: ['express', 'api', 'node', '後端'] },
    { value: 'fullstack-framework', label: '全端框架（Next.js / Nuxt）', keywords: ['next', 'nuxt', '全端', 'ssr'] },
    { value: 'db-integration', label: '資料庫整合與 ORM', keywords: ['mongodb', 'prisma', 'supabase', '資料庫'] },
    { value: 'deploy', label: '部署與 CI/CD 工作流', keywords: ['部署', 'vercel', 'netlify', 'ci/cd', 'docker'] }
  ],
  uiux: [
    { value: 'figma-basic', label: 'Figma 基礎操作與元件', keywords: ['figma', '設計'] },
    { value: 'figma-advanced', label: 'Figma 進階（Auto Layout / 變數）', keywords: ['figma', 'auto layout', '變數', 'variant'] },
    { value: 'ux-research', label: '使用者研究與訪談', keywords: ['使用者', 'user', '訪談', 'usability', '研究'] },
    { value: 'wireframe', label: '線框圖與資訊架構', keywords: ['wireframe', '線框', '資訊架構', 'ia'] },
    { value: 'prototype', label: '互動原型與 Micro-interaction', keywords: ['prototype', '原型', '互動', '微互動', 'motion'] },
    { value: 'design-system', label: '設計系統與 Design Token', keywords: ['design system', '設計系統', 'token', '組件庫'] },
    { value: 'ui-visual', label: '視覺設計與色彩理論', keywords: ['ui', '視覺', '色彩', '排版', '字體'] }
  ],
  data: [
    { value: 'python', label: 'Python 與資料處理（Pandas）', keywords: ['python', 'pandas', '清洗'] },
    { value: 'stats', label: '統計與資料視覺化', keywords: ['統計', '視覺化', '儀表板', '報表'] },
    { value: 'ml', label: '機器學習', keywords: ['機器學習', 'scikit-learn', '模型'] },
    { value: 'nlp', label: '自然語言處理與深度學習', keywords: ['nlp', '自然語言', '深度學習'] },
    { value: 'behavior', label: '用戶行為與商業分析', keywords: ['用戶', '行為', '分析', '商業'] }
  ],
  graphic: [
    { value: 'layout', label: '排版與字體設計', keywords: ['排版', '字體', 'typography', '編排'] },
    { value: 'illustrator', label: 'Illustrator 向量繪圖', keywords: ['illustrator', '向量'] },
    { value: 'photoshop', label: 'Photoshop 影像處理', keywords: ['photoshop', '影像'] },
    { value: 'branding', label: '品牌識別設計', keywords: ['品牌', 'logo', '識別'] },
    { value: 'social', label: '社群與行銷素材', keywords: ['社群', '行銷', '素材'] }
  ],
  product: [
    { value: 'strategy', label: '產品策略與市場分析', keywords: ['產品', '策略', '市場'] },
    { value: 'user-story', label: '使用者故事與需求文件', keywords: ['user story', '需求', 'prd'] },
    { value: 'analytics', label: '數據分析與 KPI 追蹤', keywords: ['數據', 'data', 'kpi', '分析'] },
    { value: 'agile', label: '敏捷開發與 Scrum 流程', keywords: ['agile', 'scrum', 'sprint', '迭代'] },
    { value: 'growth', label: '成長駭客與 A/B 測試', keywords: ['growth', 'a/b', '成長', '實驗'] }
  ]
}

export const careerExpLevels = [
  { value: 'beginner', label: '完全新手，還沒接觸過', icon: '🌱', weight: 0 },
  { value: 'student', label: '學過一點，做過簡單練習', icon: '📖', weight: 1 },
  { value: 'junior', label: '有基礎能力，想做完整專案', icon: '🚀', weight: 2 },
  { value: 'mid', label: '有工作經驗，想深化特定技術', icon: '⚡', weight: 3 }
]

export const careerGoals = [
  { value: 'career-switch', label: '轉職進入科技業', keywords: ['基礎', '入門'] },
  { value: 'skill-up', label: '提升目前工作技能', keywords: ['進階', '效能', '架構'] },
  { value: 'side-project', label: '做出自己的 Side Project', keywords: ['實戰', '專案'] },
  { value: 'freelance', label: '接案 / 自由工作者', keywords: ['實戰', '品牌', '官網'] }
]

export const careerScenarios = [
  {
    id: 'scenario1',
    title: '情境題 (1/4)',
    subtitle: '如果你有一週時間做 Side Project，你比較想做哪一類？',
    options: [
      { value: 'ui', label: '品牌形象網站或作品集，注重視覺與體驗', icon: '🎨', keywords: ['landing', '品牌', '官網', 'ui', '設計', '作品集', '視覺'] },
      { value: 'webapp', label: '一個有會員系統、資料庫的完整 Web App', icon: '🔐', keywords: ['電商', '聊天', '系統', '管理', '登入', 'kanban', '訂位', 'saas'] },
      { value: 'tool', label: '串接 API 的實用小工具（天氣、匯率、翻譯等）', icon: '🔌', keywords: ['api', '串接', 'cms', '部落格', '工具'] },
      { value: 'game', label: '互動遊戲或動態視覺化作品', icon: '🎮', keywords: ['遊戲', 'canvas', '動畫', 'animation', '互動', 'gsap'] }
    ]
  },
  {
    id: 'scenario2',
    title: '情境題 (2/4)',
    subtitle: '你更重視作品的哪個面向？',
    options: [
      { value: 'visual', label: '視覺細膩，動畫流暢，讓人眼前一亮', icon: '✨', keywords: ['動畫', 'animation', 'gsap', 'motion', '視覺', 'landing', 'css'] },
      { value: 'functional', label: '功能完整，架構清晰，像真正上線的產品', icon: '🏗️', keywords: ['電商', '管理', 'cms', 'saas', '儀表板', '系統', '架構'] },
      { value: 'practical', label: '實用至上，能解決真實場景的需求', icon: '🛠️', keywords: ['訂位', '點餐', '學習', '社群', '聊天', '工具'] },
      { value: 'scalable', label: '可擴展，支援多人協作與團隊開發', icon: '📐', keywords: ['typescript', '測試', 'ci/cd', '架構', '設計系統', '效能'] }
    ]
  },
  {
    id: 'scenario3',
    title: '情境題 (3/4)',
    subtitle: '當你學一門新技術時，你更傾向哪種學習方式？',
    options: [
      { value: 'follow', label: '跟著老師一步步做完整專案，邊做邊學', icon: '📺', keywords: ['實戰', '專案', '入門', '基礎'] },
      { value: 'concept', label: '先搞懂觀念原理，再自己動手實作', icon: '📚', keywords: ['觀念', '原理', '進階', '架構'] },
      { value: 'tinker', label: '直接看範例 Code、動手改，從錯誤中學習', icon: '🧪', keywords: ['實戰', '進階', '效能', '部署'] },
      { value: 'doc', label: '閱讀官方文件，搭配小範例反覆練習', icon: '📖', keywords: ['typescript', 'api', '文件', '基礎'] }
    ]
  },
  {
    id: 'scenario4',
    title: '情境題 (4/4)',
    subtitle: '以下哪個真實場景的挑戰最吸引你去解決？',
    options: [
      { value: 'rwd', label: '一個在手機上跑版的電商頁面，需要重做響應式佈局', icon: '📱', keywords: ['css', '響應式', 'rwd', '切版', '佈局', 'tailwind', 'bootstrap'] },
      { value: 'perf', label: '一個載入很慢的 SPA，需要做效能優化與 Code Splitting', icon: '⚡', keywords: ['效能', '優化', 'vite', 'webpack', 'lazy', 'ssr', '部署'] },
      { value: 'collab', label: '一個多人協作的後台系統，需要規劃元件架構與狀態管理', icon: '🧩', keywords: ['元件', '狀態', 'pinia', 'redux', 'vue', 'react', '架構', '設計系統'] },
      { value: 'fullstack-challenge', label: '一個從零到部署的全端專案，前後端都要自己來', icon: '🚀', keywords: ['全端', 'next', 'nuxt', 'express', '部署', 'api', '資料庫', '實戰'] },
      { value: 'ux', label: '一個使用者反饋很差的 App，需要重新設計操作流程', icon: '🎯', keywords: ['ui', 'ux', '設計', 'figma', '使用者', '原型', '訪談'] }
    ]
  }
]
