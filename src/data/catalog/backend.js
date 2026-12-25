/** 後端開發的課程。欄位說明見 courses.js */
export default [
  /* ── 基礎 ── */
  {
    id: 43, level: '基礎', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: 'Node.js 後端入門',
    description: '搞懂瀏覽器和伺服器怎麼溝通，寫出第一組留言板 API',
    covers: 'HTTP 協定、路由處理、中介層與 Express',
    hours: 6, lessonCount: 16, rating: 4.7, students: 2850,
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
    description: '把需求拆成資料表，自己撈得出想要的資料',
    covers: 'MySQL / PostgreSQL、資料表設計、JOIN 與索引',
    hours: 5, lessonCount: 14, rating: 4.6, students: 2340,
    outcomes: ['把需求拆成合理的資料表', '用 JOIN 查出跨表的資料', '用索引改善太慢的查詢'],
    suits: ['想自己撈資料的企劃或分析師', '剛開始學後端'],
    notFor: [{ who: '已經常寫 SQL 的人', instead: 57 }],
    requires: [], ready: '會用試算表就能開始',
    tools: 'PostgreSQL、DBeaver（免費）',
    work: '一個訂單資料庫與查詢範例', practice: 70
  },
  {
    id: 45, level: '基礎', topic: '伺服器與 API', instructor: '李柏翰',
    title: 'RESTful API 設計',
    description: '設計一看就懂、改版也不會弄壞別人的 API',
    covers: '資源命名、HTTP 方法、狀態碼與 API 版本管理最佳實踐',
    hours: 4, lessonCount: 12, rating: 4.5, students: 1980,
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
    title: '登入與權限：JWT、OAuth',
    description: '做出安全的會員系統，支援 Google 登入',
    covers: '驗證與授權：JWT、Session、OAuth 2.0 與第三方登入',
    hours: 6, lessonCount: 16, rating: 4.7, students: 1680,
    outcomes: ['做出安全的登入與登出', '用 JWT 管理存取權限', '串接 Google 等第三方登入'],
    suits: ['會寫 API，要做會員系統', '想釐清登入安全的觀念'],
    notFor: [{ who: '還沒寫過 API 的人', instead: 43 }],
    requires: [43, 45], ready: '能用 Express 寫出 API',
    tools: 'VS Code、Node.js（免費）',
    work: '含第三方登入的會員系統', practice: 60
  },
  {
    id: 47, level: '進階', topic: '部署與架構', instructor: '李柏翰', framework: 'Docker',
    title: 'Docker 與自動部署',
    description: '一個指令啟動整個專案，推上 GitHub 就自動部署',
    covers: 'Dockerfile、Docker Compose 與 CI/CD 流水線',
    hours: 7, lessonCount: 18, rating: 4.6, students: 1420,
    outcomes: ['把應用程式包成映像檔', '用 Compose 一次啟動多個服務', '設定自動建置與部署'],
    suits: ['常說「在我電腦可以跑」的開發者', '要負責部署的小團隊'],
    notFor: [{ who: '還沒寫過後端的人', instead: 43 }],
    requires: [43], ready: '會用終端機下指令',
    tools: 'Docker Desktop（個人免費）、GitHub 帳號',
    work: '可以一鍵啟動的專案環境', practice: 70
  },
  {
    id: 48, level: '進階', topic: '資料庫', instructor: '李柏翰', framework: 'MongoDB',
    title: 'MongoDB 資料建模',
    description: '替常常變動的資料，設計查得快、改得動的結構',
    covers: 'NoSQL 文件模型、聚合管道、索引與 Mongoose',
    hours: 5, lessonCount: 14, rating: 4.5, students: 1360,
    outcomes: ['判斷資料適合 SQL 還是 NoSQL', '用聚合管道整理資料', '用 Mongoose 串接 Node.js'],
    suits: ['資料格式常常變動的專案', '會 SQL，想補另一種資料庫'],
    notFor: [{ who: '第一次接觸資料庫的人', instead: 44 }],
    requires: [43, 44], ready: '會寫基本查詢與 Node.js',
    tools: 'MongoDB Atlas 帳號（免費方案）',
    work: '一個內容平台的資料模型', practice: 65
  },
  {
    id: 80, level: '進階', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: '串接大型語言模型 API',
    description: '替產品加上會回答問題的功能，並顧好費用與安全',
    covers: 'AI 大型語言模型（LLM）、逐字回覆、RAG 依文件回答與成本控制',
    hours: 6, lessonCount: 18, rating: 4.8, students: 520, isNew: true,
    outcomes: ['串接模型 API，做出逐字顯示的回覆', '讓回答依據你提供的資料，不亂編', '控制費用、速度與惡意輸入的風險'],
    suits: ['會寫 API，想在產品加入 AI 功能', '想了解 AI 功能背後怎麼運作的工程師'],
    notFor: [{ who: '還沒寫過 API 的人', instead: 43 }, { who: '想自己訓練模型的人', instead: 56 }],
    requires: [43, 45], ready: '能用 Node.js 寫出 API',
    tools: 'VS Code、Node.js、任一家模型服務帳號（依用量計費，練習用量很小）',
    work: '會引用文件回答的客服 API', practice: 65
  },
  /* ── 實戰 ── */
  {
    id: 49, level: '實戰', topic: '伺服器與 API', instructor: '李柏翰', framework: 'Node.js',
    title: '電商後端 API',
    description: '做出商品、訂單、金流齊全，可以交給前端串接的後端',
    covers: '商品管理、購物車、訂單與金流串接',
    hours: 10, lessonCount: 24, rating: 4.8, students: 1920,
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
    title: '即時通知系統',
    description: '讓使用者立刻收到消息，斷線也補得回來',
    covers: 'WebSocket、Socket.io 即時推播、聊天室與上線狀態',
    hours: 8, lessonCount: 20, rating: 4.6, students: 1280,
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
    title: '微服務架構拆分',
    description: '把一個大系統拆成三個服務，出錯也不會一起倒',
    covers: '服務拆分、Docker、Message Queue 與 API Gateway',
    hours: 9, lessonCount: 22, rating: 4.7, students: 1150,
    tags: ['Docker', 'RabbitMQ', 'API Gateway', 'Microservices'],
    outcomes: ['判斷系統需不需要拆分', '用訊息佇列串起多個服務', '用 API Gateway 統一入口'],
    suits: ['系統越來越大、難以維護的團隊', '想往架構方向發展的後端工程師'],
    notFor: [{ who: '還沒用過 Docker 的人', instead: 47 }],
    requires: [43, 45, 47], ready: '會 Docker 與 API 開發',
    tools: 'Docker Desktop（個人免費）',
    work: '由三個服務組成的訂單系統', practice: 85
  }
]
