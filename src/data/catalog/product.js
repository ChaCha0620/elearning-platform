/** 產品策略的課程。欄位說明見 courses.js */
export default [
  /* ── 基礎 ── */
  {
    id: 70, level: '基礎', topic: '產品管理', instructor: '鄭宇翔',
    title: '產品經理入門：角色與工作流程',
    description: 'PM 的職責範疇、跨部門協作、產品生命週期與路線圖',
    hours: 5, lessonCount: 14, priceValue: 690, rating: 4.7, students: 2350, isHot: true,
    photo: '1553877522-43269d4ea984',
    outcomes: ['說明 PM 每天在做什麼', '和設計、工程順利合作', '畫出簡單的產品路線圖'],
    suits: ['想轉 PM，先確認適不適合', '剛被指派帶產品'],
    notFor: [{ who: '已經有 PM 經驗的人', instead: 73 }],
    requires: [], ready: '不需要技術背景',
    tools: '文件與試算表即可',
    work: '一份產品路線圖草案', practice: 45
  },
  {
    id: 71, level: '基礎', topic: '市場與成長', instructor: '鄭宇翔',
    title: '市場研究與競品分析',
    description: 'TAM/SAM/SOM、SWOT 分析與競品功能矩陣建構',
    hours: 4, lessonCount: 12, priceValue: 490, rating: 4.5, students: 1780,
    photo: '1454165804606-c3d57bc86b40',
    outcomes: ['估算市場規模', '拆解競品的優缺點', '找到產品可以切入的位置'],
    suits: ['想驗證點子的創業者', '需要寫提案的企劃與行銷'],
    notFor: [{ who: '想做使用者訪談的人', instead: 32 }],
    requires: [], ready: '會查資料與使用試算表',
    tools: '試算表即可',
    work: '一份競品分析報告', practice: 60
  },
  {
    id: 72, level: '基礎', topic: '產品管理', instructor: '鄭宇翔',
    title: '需求文件與 User Story 撰寫',
    description: 'PRD、使用者故事、驗收標準與 Jira 管理流程',
    hours: 4, lessonCount: 12, priceValue: 490, rating: 4.6, students: 1950,
    photo: '1552664730-d307ca884978',
    outcomes: ['把想法寫成清楚的 PRD', '寫出工程師看得懂的使用者故事', '訂出可以驗收的標準'],
    suits: ['常被問「所以要做什麼」的企劃', '需要和工程師溝通需求'],
    notFor: [{ who: '想管理開發流程的人', instead: 75 }],
    requires: [], ready: '參與過專案會更容易理解',
    tools: 'Jira 或 Notion（免費方案）',
    work: '一份完整的功能需求文件', practice: 65
  },
  /* ── 進階 ── */
  {
    id: 73, level: '進階', topic: '市場與成長', instructor: '鄭宇翔', framework: 'GA4',
    title: '數據驅動產品決策',
    description: 'A/B 測試、漏斗分析、留存率追蹤與 Google Analytics 4 實務',
    hours: 6, lessonCount: 16, priceValue: 1790, rating: 4.7, students: 1480, isNew: true,
    photo: '1460925895917-afdab827c52f',
    outcomes: ['替產品訂出關鍵指標', '用漏斗找出使用者流失的地方', '規劃一次有效的 A/B 測試'],
    suits: ['有數據但不知道怎麼用的 PM', '想用數據說話的設計師與行銷'],
    notFor: [{ who: '還不了解產品工作的人', instead: 70 }],
    requires: [70], ready: '參與過產品或網站經營',
    tools: 'Google Analytics 4（免費）',
    work: '一份指標與實驗規劃', practice: 60
  },
  {
    id: 74, level: '進階', topic: '市場與成長', instructor: '鄭宇翔',
    title: '產品成長策略與 Growth Hacking',
    description: 'AARRR 模型、病毒迴圈、推薦系統與付費轉換優化',
    hours: 6, lessonCount: 15, priceValue: 1690, rating: 4.6, students: 1350,
    photo: '1533750349088-cd871a92f312',
    outcomes: ['用 AARRR 檢查成長瓶頸', '設計讓使用者願意分享的機制', '找出提高付費轉換的做法'],
    suits: ['產品上線了，使用者卻沒增加', '負責成長或行銷'],
    notFor: [{ who: '還不會看產品數據的人', instead: 73 }],
    requires: [70, 73], ready: '懂基本的產品指標',
    tools: '試算表即可',
    work: '一份成長實驗清單', practice: 55
  },
  {
    id: 75, level: '進階', topic: '產品管理', instructor: '鄭宇翔',
    title: 'Agile 敏捷開發與 Scrum 實踐',
    description: 'Sprint 規劃、Daily Stand-up、回顧會議與敏捷看板管理',
    hours: 5, lessonCount: 14, priceValue: 1490, rating: 4.5, students: 1620,
    photo: '1531498860502-7c67cf02f657',
    outcomes: ['規劃並執行兩週的 Sprint', '主持站會與回顧會議', '用看板掌握團隊進度'],
    suits: ['團隊常延期，想改善流程', '準備擔任 Scrum Master'],
    notFor: [{ who: '還沒參與過團隊專案的人', instead: 70 }],
    requires: [70], ready: '有團隊合作的經驗',
    tools: 'Jira 或 Trello（免費方案）',
    work: '一份 Sprint 計畫與回顧紀錄', practice: 60
  },
  /* ── 實戰 ── */
  {
    id: 76, level: '實戰', topic: '產品管理', instructor: '鄭宇翔',
    title: '實戰：從零到一打造 MVP',
    description: '驗證假說、快速原型、用戶測試與迭代上線的完整流程',
    hours: 10, lessonCount: 24, priceValue: 4290, rating: 4.8, students: 1680, isHot: true,
    photo: '1559136555-9303baea8ebd',
    tags: ['MVP', 'Lean Startup', 'Prototype', 'Validation'],
    outcomes: ['把點子縮小成可以驗證的版本', '做出原型並找人測試', '依回饋決定繼續或調整'],
    suits: ['有點子想試試看', '需要 PM 作品的轉職者'],
    notFor: [{ who: '還沒寫過需求文件的人', instead: 72 }],
    requires: [70, 71, 72], ready: '了解 PM 的基本工作',
    tools: 'Figma 或無程式碼工具（免費方案）',
    work: '一個經過驗證的 MVP', practice: 90
  },
  {
    id: 77, level: '實戰', topic: '市場與成長', instructor: '鄭宇翔',
    title: '實戰：SaaS 產品策略規劃',
    description: '定價模型、Onboarding 流程、Churn 分析與訂閱制營運策略',
    hours: 8, lessonCount: 20, priceValue: 3490, rating: 4.7, students: 1240, isNew: true,
    photo: '1460925895917-afdab827c52f',
    tags: ['SaaS', 'Pricing', 'Retention', 'Subscription'],
    outcomes: ['設計合理的訂閱方案', '改善新用戶的第一次體驗', '分析流失原因並提出對策'],
    suits: ['在 SaaS 公司工作的 PM', '想做訂閱制產品的創業者'],
    notFor: [{ who: '還不熟產品數據的人', instead: 73 }],
    requires: [70, 73, 74], ready: '懂產品指標與成長策略',
    tools: '試算表、簡報工具',
    work: '一份 SaaS 產品策略書', practice: 85
  },
  {
    id: 78, level: '實戰', topic: '產品管理', instructor: '鄭宇翔',
    title: '實戰：產品路線圖與利害關係人溝通',
    description: '優先級排序框架、路線圖工具與跨部門簡報技巧',
    hours: 7, lessonCount: 18, priceValue: 2990, rating: 4.6, students: 1380,
    photo: '1542626991-cbc4e32524cc',
    tags: ['Roadmap', 'Stakeholder', 'Communication', 'Prioritization'],
    outcomes: ['用框架排出功能的優先順序', '畫出不同對象都看得懂的路線圖', '在會議中取得共識'],
    suits: ['常被各部門拉扯的 PM', '要向主管提案'],
    notFor: [{ who: '還沒寫過需求文件的人', instead: 72 }],
    requires: [70, 72, 75], ready: '實際參與過產品規劃',
    tools: '試算表、簡報工具',
    work: '一份季度路線圖與簡報', practice: 85
  }
]
