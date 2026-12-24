/** 後端開發的課程。欄位說明見 courses.js */
export default [
  /* ── 基礎 ── */
  {
    id: 43, level: '基礎', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: 'Node.js 基礎與伺服器概念',
    description: '從零認識後端開發：HTTP 協定、路由處理與 Express 入門',
    hours: 6, lessonCount: 16, priceValue: 790, rating: 4.7, students: 2850, isHot: true,
    photo: '1558494949-ef010cbdcc31',
    outcomes: ['說明瀏覽器和伺服器怎麼溝通', '用 Express 寫出第一支 API', '處理路由、參數與錯誤'],
    suits: ['會 JavaScript，想跨到後端', '想懂後端怎麼運作的前端工程師'],
    notFor: [{ who: '還不會 JavaScript 的人', instead: 2 }],
    requires: [2], ready: '會寫 JavaScript 函式',
    tools: 'VS Code、Node.js、Postman（免費）',
    work: '一組留言板 API', practice: 65
  },
  {
    id: 44, level: '基礎', topic: '資料庫', instructor: '李柏翰', framework: 'PostgreSQL',
    title: 'SQL 資料庫設計與查詢',
    description: 'MySQL / PostgreSQL 基礎：資料表設計、JOIN、索引與效能優化',
    hours: 5, lessonCount: 14, priceValue: 690, rating: 4.6, students: 2340,
    photo: '1544383835-bda2bc66a55d',
    outcomes: ['把需求拆成合理的資料表', '用 JOIN 查出跨表的資料', '用索引改善太慢的查詢'],
    suits: ['想自己撈資料的企劃或分析師', '剛開始學後端'],
    notFor: [{ who: '已經常寫 SQL 的人', instead: 57 }],
    requires: [], ready: '會用試算表就能開始',
    tools: 'PostgreSQL、DBeaver（免費）',
    work: '一個訂單資料庫與查詢範例', practice: 70
  },
  {
    id: 45, level: '基礎', topic: '伺服器與 API', instructor: '李柏翰',
    title: 'RESTful API 設計原則',
    description: '資源命名、HTTP 方法、狀態碼與 API 版本管理最佳實踐',
    hours: 4, lessonCount: 12, priceValue: 490, rating: 4.5, students: 1980,
    photo: '1504639725590-34d0984388bd',
    outcomes: ['設計一看就懂的 API 路徑', '選對 HTTP 方法與狀態碼', '規劃不會弄壞舊版的更新方式'],
    suits: ['要和後端討論規格的前端工程師', '剛開始寫 API'],
    notFor: [{ who: '想直接動手寫伺服器的人', instead: 43 }],
    requires: [], ready: '知道網頁會向伺服器要資料',
    tools: 'Postman（免費）',
    work: '一份完整的 API 規格文件', practice: 50
  },
  /* ── 進階 ── */
  {
    id: 46, level: '進階', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: '驗證與授權：JWT、OAuth 2.0',
    description: 'Token 機制、Session 管理與第三方登入整合實務',
    hours: 6, lessonCount: 16, priceValue: 1790, rating: 4.7, students: 1680,
    photo: '1555949963-ff9fe0c870eb',
    outcomes: ['做出安全的登入與登出', '用 JWT 管理存取權限', '串接 Google 等第三方登入'],
    suits: ['會寫 API，要做會員系統', '想釐清登入安全的觀念'],
    notFor: [{ who: '還沒寫過 API 的人', instead: 43 }],
    requires: [43, 45], ready: '能用 Express 寫出 API',
    tools: 'VS Code、Node.js（免費）',
    work: '含第三方登入的會員系統', practice: 60
  },
  {
    id: 47, level: '進階', topic: '部署與架構', instructor: '李柏翰', framework: 'Docker',
    title: 'Docker 容器化與部署流程',
    description: 'Dockerfile 撰寫、Docker Compose 編排與 CI/CD 基礎流水線',
    hours: 7, lessonCount: 18, priceValue: 1990, rating: 4.6, students: 1420, isNew: true,
    photo: '1605745341112-85968b19335b',
    outcomes: ['把應用程式包成映像檔', '用 Compose 一次啟動多個服務', '設定自動建置與部署'],
    suits: ['常說「在我電腦可以跑」的開發者', '要負責部署的小團隊'],
    notFor: [{ who: '還沒寫過後端的人', instead: 43 }],
    requires: [43], ready: '會用終端機下指令',
    tools: 'Docker Desktop（個人免費）、GitHub 帳號',
    work: '可以一鍵啟動的專案環境', practice: 70
  },
  {
    id: 48, level: '進階', topic: '資料庫', instructor: '李柏翰', framework: 'MongoDB',
    title: 'NoSQL 資料庫：MongoDB 資料建模',
    description: '文件模型、聚合管道、索引策略與 Mongoose ODM 整合',
    hours: 5, lessonCount: 14, priceValue: 1490, rating: 4.5, students: 1360,
    photo: '1544197150-b99a580bb7a8',
    outcomes: ['判斷資料適合 SQL 還是 NoSQL', '用聚合管道整理資料', '用 Mongoose 串接 Node.js'],
    suits: ['資料格式常常變動的專案', '會 SQL，想補另一種資料庫'],
    notFor: [{ who: '第一次接觸資料庫的人', instead: 44 }],
    requires: [43, 44], ready: '會寫基本查詢與 Node.js',
    tools: 'MongoDB Atlas 帳號（免費方案）',
    work: '一個內容平台的資料模型', practice: 65
  },
  /* ── 實戰 ── */
  {
    id: 49, level: '實戰', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: '實戰：全端電商 API 開發',
    description: '從商品管理、購物車到金流串接，打造完整後端服務',
    hours: 10, lessonCount: 24, priceValue: 4290, rating: 4.8, students: 1920, isHot: true,
    photo: '1556742049-0cfed4f6a45d',
    tags: ['Node.js', 'Express', 'PostgreSQL', 'Stripe'],
    outcomes: ['規劃電商後端的整體架構', '完成商品、訂單與金流串接', '寫測試並部署上線'],
    suits: ['想要後端代表作的轉職者', '想懂金流與訂單的開發者'],
    notFor: [{ who: '還沒做過會員驗證的人', instead: 46 }],
    requires: [43, 44, 45, 46], ready: '會寫 API 與資料庫查詢',
    tools: 'VS Code、Node.js、Stripe 測試帳號（免費）',
    work: '可供前端串接的電商 API', practice: 90
  },
  {
    id: 50, level: '實戰', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: '實戰：即時通知系統 (WebSocket)',
    description: '使用 Socket.io 實作即時推播、聊天室與上線狀態管理',
    hours: 8, lessonCount: 20, priceValue: 3490, rating: 4.6, students: 1280,
    photo: '1551434678-e076c223a692',
    tags: ['Node.js', 'Socket.io', 'Redis', 'WebSocket'],
    outcomes: ['用 Socket.io 做出即時推播', '管理聊天室與上線狀態', '處理斷線與重新連線'],
    suits: ['產品需要即時功能的開發者', '想挑戰進階後端題目'],
    notFor: [{ who: '還沒寫過 Node.js 的人', instead: 43 }],
    requires: [43, 45, 48], ready: '會 Node.js 與資料庫',
    tools: 'VS Code、Node.js（免費）',
    work: '一個即時通知服務', practice: 90
  },
  {
    id: 51, level: '實戰', topic: '部署與架構', instructor: '李柏翰', framework: 'Docker',
    title: '實戰：微服務架構拆分',
    description: '拆分單體應用為微服務，搭配 Docker、Message Queue 與 API Gateway',
    hours: 9, lessonCount: 22, priceValue: 3990, rating: 4.7, students: 1150, isNew: true,
    photo: '1451187580459-43490279c0fa',
    tags: ['Docker', 'RabbitMQ', 'API Gateway', 'Microservices'],
    outcomes: ['判斷系統需不需要拆分', '用訊息佇列串起多個服務', '用 API Gateway 統一入口'],
    suits: ['系統越來越大、難以維護的團隊', '想往架構方向發展的後端工程師'],
    notFor: [{ who: '還沒用過 Docker 的人', instead: 47 }],
    requires: [43, 45, 47], ready: '會 Docker 與 API 開發',
    tools: 'Docker Desktop（個人免費）',
    work: '由三個服務組成的訂單系統', practice: 85
  }
]
