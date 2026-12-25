/**
 * 常見搭配：給還沒想好的人一個起點，每一門都可以自由增減。
 * 只存課程 id；價格由購物車的組合優惠計算，自己選的組合折扣也一樣。
 */
export const bundles = [
  {
    id: 'fe-react', domain: 'frontendDev', name: '前端工程師', subtitle: 'React 技術棧',
    description: '從 JS 基礎到電商實戰，建立完整前端技能樹。',
    tagline: '適合：轉職前端 ／ 已有 HTML/CSS 基礎',
    icon: 'code-duotone', color: '#3672B5', courseIds: [2, 3, 5, 8]
  },
  {
    id: 'fe-vue', domain: 'frontendDev', name: '前端工程師', subtitle: 'Vue 技術棧',
    description: '從 Vue 元件開發、狀態管理到學習平台，完成一個完整的產品。',
    tagline: '適合：偏好 Vue 生態 ／ 已有 JS 基礎',
    icon: 'cube-duotone', color: '#42B883', courseIds: [20, 21, 23, 27]
  },
  {
    id: 'uiux', domain: 'uiuxDesign', name: 'UI/UX 設計師', subtitle: '從研究到落地',
    description: '掌握設計原則、Figma 工具與原型測試，建立完整設計作品集。',
    tagline: '適合：轉職設計 ／ 想提升介面設計能力',
    icon: 'sparkle-fill', color: '#8B5CF6', courseIds: [11, 12, 14, 17]
  },
  {
    id: 'backend', domain: 'backendDev', name: '後端開發入門', subtitle: 'Node.js 全端思維',
    description: '從伺服器基礎、API 設計到會員驗證，拓展全端能力。',
    tagline: '適合：前端想補後端 ／ 想了解伺服器運作',
    icon: 'hard-drives-duotone', color: '#059669', courseIds: [43, 44, 45, 46]
  },
  {
    id: 'data', domain: 'dataScience', name: '資料分析入門', subtitle: 'Python 數據分析',
    description: '從 Python 入門到顧客分群，用資料提出可以執行的建議。',
    tagline: '適合：想轉資料分析 ／ 對 AI 有興趣',
    icon: 'chart-line-up', color: '#D97706', courseIds: [52, 54, 53, 58]
  },
  {
    id: 'product', domain: 'productStrategy', name: '產品經理', subtitle: '從洞察到落地',
    description: '學習市場研究、需求管理與數據決策，帶領產品從 0 到 1。',
    tagline: '適合：想轉 PM ／ 設計師想懂產品思維',
    icon: 'rocket-launch-duotone', color: '#E11D48', courseIds: [70, 71, 72, 76]
  },
  {
    id: 'graphic', domain: 'graphicDesign', name: '平面設計師', subtitle: '從排版到品牌',
    description: '從排版原理、向量繪圖到品牌視覺，完成一套品牌識別作品。',
    tagline: '適合：想接設計案 ／ 想補視覺基礎',
    icon: 'palette-duotone', color: '#EC4899', courseIds: [61, 62, 65, 67]
  },
  {
    id: 'ai-app', domain: 'backendDev', name: 'AI 應用開發', subtitle: '替產品加上語言模型',
    description: '從 JavaScript、伺服器到 API 設計，做出會引用文件回答的客服。',
    tagline: '適合：想做 AI 功能的工程師 ／ 會一點網頁的人',
    icon: 'robot-duotone', color: '#0E7490', courseIds: [2, 43, 45, 80]
  },
  {
    id: 'ai-work', domain: 'productStrategy', name: 'AI 工作流', subtitle: '不寫程式也能用',
    description: '把重複的工作交給自動流程，並規劃一個值得做的 AI 功能。',
    tagline: '適合：上班族 ／ 被指派帶 AI 專案的人',
    icon: 'sparkle-fill', color: '#B45309', courseIds: [81, 70, 72, 82]
  }
]
