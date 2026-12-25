/**
 * 斜槓潛力測驗的題目與六個方向的計分表。
 * 每個答案加多少分都列在這裡，結果頁的「為什麼」就是由加分最多的答案產生。
 */

export const quizQuestions = [
  {
    stage: 0, stageLabel: '背景調查', type: 'grid',
    title: '你目前從事或最接近哪個職業領域？',
    subtitle: '選擇最接近的選項即可，這將幫助我們理解你的起點。',
    tag: '基本資料',
    options: [
      { value: 'tech', label: '科技業', icon: 'laptop-duotone', en: 'Technology' },
      { value: 'finance', label: '金融業', icon: 'coins-duotone', en: 'Finance' },
      { value: 'marketing', label: '行銷廣告', icon: 'megaphone-duotone', en: 'Marketing' },
      { value: 'education', label: '教育業', icon: 'chalkboard-teacher-duotone', en: 'Education' },
      { value: 'design', label: '設計創意', icon: 'palette-duotone', en: 'Design' },
      { value: 'medical', label: '醫療業', icon: 'first-aid-kit-duotone', en: 'Healthcare' },
      { value: 'student', label: '學生', icon: 'backpack-duotone', en: 'Student' },
      { value: 'other', label: '其他領域', icon: 'shapes-duotone', en: 'Other' }
    ]
  },
  {
    stage: 0, stageLabel: '背景調查', type: 'pill',
    title: '你有多少年的工作經驗？',
    subtitle: '含實習與 Part-time 皆可。',
    tag: '基本資料',
    options: [
      { value: '0', label: '尚未就業' },
      { value: '0-1', label: '不到 1 年' },
      { value: '1-3', label: '1\u00a0~\u00a03 年' },
      { value: '3-5', label: '3\u00a0~\u00a05 年' },
      { value: '5-10', label: '5\u00a0~\u00a010 年' },
      { value: '10+', label: '10 年以上' }
    ]
  },
  {
    stage: 0, stageLabel: '背景調查', type: 'list',
    title: '你目前面臨的最大職涯困擾是？',
    subtitle: '選擇最有共鳴的一個描述。',
    tag: '職涯洞察',
    options: [
      { value: 'stuck', label: '感覺職涯停滯不前', desc: '已經很久沒有成長的感覺，每天都在重複' },
      { value: 'income', label: '想增加額外收入來源', desc: '薪水成長有限，想靠副業提升收入' },
      { value: 'passion', label: '想做真正有熱情的事', desc: '目前的工作不是真正想做的，缺少動力' },
      { value: 'pivot', label: '正在考慮轉換跑道', desc: '想轉到不同領域，但不確定方向' },
      { value: 'skill', label: '想培養新的專業技能', desc: '希望學習新技能，為未來做準備' }
    ]
  },
  {
    stage: 1, stageLabel: '技能盤點', type: 'multi', maxSelect: 3,
    title: '以下哪些是你覺得自己「做起來特別順手」的能力？',
    subtitle: '不需要是專家等級，選擇你相對擅長的即可。最多選 3 項。',
    tag: '能力盤點',
    options: [
      { value: 'writing', label: '文案撰寫', icon: 'pencil-simple-duotone' }, { value: 'visual', label: '視覺美感', icon: 'eye-duotone' },
      { value: 'data', label: '數據分析', icon: 'chart-bar-duotone' }, { value: 'coding', label: '程式撰寫', icon: 'code-duotone' },
      { value: 'communication', label: '溝通表達', icon: 'chats-circle-duotone' }, { value: 'project-mgmt', label: '專案管理', icon: 'kanban-duotone' },
      { value: 'research', label: '市場調查', icon: 'binoculars-duotone' }, { value: 'video', label: '影片製作', icon: 'video-camera-duotone' },
      { value: 'teaching', label: '教學分享', icon: 'chalkboard-teacher-duotone' }, { value: 'sales', label: '銷售談判', icon: 'handshake-duotone' },
      { value: 'problem-solving', label: '問題解決', icon: 'puzzle-piece-duotone' }, { value: 'creativity', label: '創意發想', icon: 'lightbulb-duotone' }
    ]
  },
  {
    stage: 1, stageLabel: '技能盤點', type: 'direction',
    title: '如果可以選一個方向深耕，你最想投入？',
    subtitle: '純粹以興趣為主，先別考慮現實因素。',
    tag: '興趣方向',
    options: [
      { value: 'code', label: '程式與技術', icon: 'code-duotone', desc: '寫程式、架網站、自動化工具' },
      { value: 'design', label: '設計與創作', icon: 'palette-duotone', desc: '平面設計、UI/UX、插畫動畫' },
      { value: 'content', label: '內容創作', icon: 'pencil-simple-duotone', desc: '寫文章、拍影片、Podcast' },
      { value: 'data', label: '數據與分析', icon: 'chart-bar-duotone', desc: '從資料找出趨勢、預測與決策' },
      { value: 'business', label: '商業與產品', icon: 'rocket-launch-duotone', desc: '產品規劃、行銷策略、經營' },
      { value: 'teaching', label: '教育與諮詢', icon: 'chalkboard-teacher-duotone', desc: '線上教學、職涯顧問、培訓' }
    ]
  },
  {
    stage: 2, stageLabel: '性向測驗', type: 'scale',
    title: '我喜歡把事情規劃得井然有序，勝過隨性發揮。',
    subtitle: '沒有對錯，選擇最接近你真實感受的答案即可。',
    tag: '人格特質',
    options: [
      { value: 'strongly-agree', label: '非常同意', en: 'Strongly Agree', dots: 4 },
      { value: 'slightly-agree', label: '稍微同意', en: 'Slightly Agree', dots: 3 },
      { value: 'slightly-disagree', label: '不太同意', en: 'Slightly Disagree', dots: 2 },
      { value: 'strongly-disagree', label: '完全不同意', en: 'Strongly Disagree', dots: 1 }
    ]
  },
  {
    stage: 2, stageLabel: '性向測驗', type: 'scale',
    title: '面對新技術時，我傾向先動手試做，而非先把文件看完。',
    subtitle: '沒有對錯，選擇最接近你真實感受的答案即可。',
    tag: '情境題',
    options: [
      { value: 'strongly-agree', label: '非常同意', en: 'Strongly Agree', dots: 4 },
      { value: 'slightly-agree', label: '稍微同意', en: 'Slightly Agree', dots: 3 },
      { value: 'slightly-disagree', label: '不太同意', en: 'Slightly Disagree', dots: 2 },
      { value: 'strongly-disagree', label: '完全不同意', en: 'Strongly Disagree', dots: 1 }
    ]
  },
  {
    stage: 2, stageLabel: '性向測驗', type: 'list',
    title: '假設你有一個週末可以做 Side Project，你會選哪種？',
    subtitle: '純粹想像，選一個最讓你興奮的方向。',
    tag: '情境題',
    options: [
      { value: 'portfolio', label: '做一個個人作品集網站', desc: '把自己的經歷用最好看的方式展現出來' },
      { value: 'tool', label: '寫一個解決日常問題的小工具', desc: '例如自動記帳、行事曆整合機器人' },
      { value: 'course', label: '整理一套教學內容並上架', desc: '把自己擅長的知識變成課程或文章' },
      { value: 'startup', label: '驗證一個小型創業 idea', desc: '快速架一個 Landing Page 測試市場反應' },
      { value: 'analysis', label: '分析一份有趣的公開資料', desc: '例如房價、球賽數據，做成圖表說故事' },
      { value: 'brand', label: '幫朋友的店設計品牌', desc: 'Logo、菜單到社群圖，統一整體視覺' }
    ]
  }
]

/** 首頁「三步驟」拿來試答的那一題（從 0 開始算） */
export const TRY_INDEX = 4

/**
 * key 是領域代號（見 domains.js）。
 * field／skills／direction／plan／handsOn／side  各題答案的加分
 * scores  四項能力指標的計分              types  人格類型，由上往下找第一個能力都符合的
 */
export const careers = [
  {
    key: 'frontendDev', title: '前端工程師', titleEn: 'Front-end Developer',
    desc: '把設計變成真正能操作的網頁，成果看得到，回饋也最即時。',
    field: { tech: 12, student: 6, design: 6 },
    skills: { coding: 12, 'problem-solving': 7, visual: 6 },
    direction: { code: 15, design: 5 }, handsOn: 5, side: { tool: 5, portfolio: 8 },
    scores: [
      { label: '邏輯思維', icon: 'brain-duotone', skills: { coding: 20, 'problem-solving': 14, data: 6 } },
      { label: '視覺實現', icon: 'desktop-duotone', skills: { visual: 20, creativity: 10, coding: 8 } },
      { label: '技術學習', icon: 'graduation-cap-duotone', skills: { coding: 16, 'problem-solving': 8 }, handsOn: 10 },
      { label: '協作溝通', icon: 'chats-circle-duotone', skills: { communication: 20, 'project-mgmt': 10 } }
    ],
    types: [
      { skills: ['coding', 'problem-solving'], title: '全棧架構型實踐者', en: 'Full-Stack Architect', desc: '你同時具備扎實的程式能力與系統性問題解決思維，能把複雜的功能拆成清楚的結構。' },
      { skills: ['coding', 'visual'], title: '視覺工程雙修者', en: 'Visual-Engineering Hybrid', desc: '你兼具美感直覺與技術思維，能同時理解設計意圖和技術限制，打造出真正好用的使用者介面。' },
      { skills: ['coding'], title: '技術導向型開發者', en: 'Tech-Oriented Developer', desc: '你對程式語言有天然的親和力，學習新技術的速度快，非常適合深耕前端開發。' },
      { skills: ['visual'], title: '介面實踐型開發者', en: 'Interface-Minded Developer', desc: '你看得出畫面的好壞，學會程式之後就能親手把想像中的介面做出來。' },
      { skills: ['problem-solving'], title: '邏輯解題型開發者', en: 'Logic-Driven Developer', desc: '你擅長拆解複雜問題、制定解決策略，這種系統化思維是優秀前端工程師的核心素養。' },
      { skills: [], title: '跨域潛力型工程師', en: 'Cross-Domain Engineer', desc: '你的多元背景為技術學習帶來獨特視角，在前端開發的路上能走出自己的特色。' }
    ]
  },
  {
    key: 'backendDev', title: '後端工程師', titleEn: 'Back-end Developer',
    desc: '設計資料與系統如何運作，適合喜歡把複雜問題拆清楚的人。',
    field: { tech: 12, finance: 6, student: 4 },
    skills: { coding: 12, 'problem-solving': 10, data: 6 },
    direction: { code: 14, data: 5 }, plan: 5, side: { tool: 9 },
    scores: [
      { label: '邏輯思維', icon: 'brain-duotone', skills: { coding: 20, 'problem-solving': 14, data: 6 } },
      { label: '系統規劃', icon: 'tree-structure-duotone', skills: { 'project-mgmt': 14, 'problem-solving': 12 }, plan: 12 },
      { label: '資料處理', icon: 'database-duotone', skills: { data: 22, coding: 10 } },
      { label: '技術學習', icon: 'graduation-cap-duotone', skills: { coding: 16, 'problem-solving': 8 }, handsOn: 10 }
    ],
    types: [
      { skills: ['coding', 'data'], title: '資料架構型工程師', en: 'Data-Architecture Engineer', desc: '你同時懂程式也懂數據，適合規劃資料怎麼存、怎麼查，讓系統跑得穩。' },
      { skills: ['coding'], title: '系統思維型工程師', en: 'System-Minded Engineer', desc: '你寫程式很順手，後端能讓你把同樣的能力用在更大的系統上。' },
      { skills: ['problem-solving'], title: '邏輯拆解型工程師', en: 'Logic-Driven Engineer', desc: '你習慣把大問題切成小問題，這正是設計 API 與資料流程需要的思考方式。' },
      { skills: ['project-mgmt'], title: '流程規劃型工程師', en: 'Process-Oriented Engineer', desc: '你擅長安排先後順序與分工，規劃服務與部署流程時會很有優勢。' },
      { skills: [], title: '跨域潛力型工程師', en: 'Cross-Domain Engineer', desc: '你的多元背景能幫你更快理解產品需求，再把它轉換成系統。' }
    ]
  },
  {
    key: 'dataScience', title: '資料分析師', titleEn: 'Data Analyst',
    desc: '用資料回答問題，產業經驗越深，分析越有價值。',
    field: { finance: 12, medical: 9, marketing: 6, tech: 6 },
    skills: { data: 14, research: 8, 'problem-solving': 6, coding: 5 },
    direction: { data: 16, business: 4 }, plan: 4, side: { analysis: 10 },
    scores: [
      { label: '數據敏感度', icon: 'chart-bar-duotone', skills: { data: 24, research: 10 } },
      { label: '邏輯思維', icon: 'brain-duotone', skills: { 'problem-solving': 16, coding: 12 }, plan: 6 },
      { label: '程式能力', icon: 'code-duotone', skills: { coding: 26 } },
      { label: '說明洞察', icon: 'chats-circle-duotone', skills: { communication: 16, writing: 10, teaching: 8 } }
    ],
    types: [
      { skills: ['data', 'coding'], title: '數據工程雙修者', en: 'Data-Engineering Hybrid', desc: '你能寫程式也看得懂數字，從資料清洗到建立模型都能自己完成。' },
      { skills: ['data'], title: '數字敏銳型分析師', en: 'Number-Sensitive Analyst', desc: '你對數字的變化很敏感，加上程式工具之後，分析的速度與深度都會提升。' },
      { skills: ['research'], title: '洞察挖掘型分析師', en: 'Insight-Mining Analyst', desc: '你習慣先找證據再下判斷，這是資料分析最重要的態度。' },
      { skills: ['problem-solving'], title: '問題導向型分析師', en: 'Question-Driven Analyst', desc: '你會先問「要解決什麼」，再決定看哪些數據，分析才不會失焦。' },
      { skills: [], title: '跨域潛力型分析師', en: 'Cross-Domain Analyst', desc: '你原本的產業經驗能幫你問出對的問題，這是只懂工具的人學不來的。' }
    ]
  },
  {
    key: 'uiuxDesign', title: 'UI/UX 設計師', titleEn: 'User Experience Designer',
    desc: '在使用者需求與畫面之間找到最好的做法，需要同理心也需要美感。',
    field: { design: 12, marketing: 6, education: 6, medical: 4 },
    skills: { visual: 9, communication: 6, research: 8, creativity: 6 },
    direction: { design: 15, content: 4 }, plan: 3, side: { portfolio: 6, startup: 6 },
    scores: [
      { label: '使用者同理', icon: 'heart-duotone', skills: { communication: 16, research: 16, teaching: 6 } },
      { label: '視覺敏銳', icon: 'eye-duotone', skills: { visual: 24, creativity: 10 } },
      { label: '流程規劃', icon: 'flow-arrow-duotone', skills: { 'project-mgmt': 12, 'problem-solving': 12 }, plan: 10 },
      { label: '創意發想', icon: 'lightbulb-duotone', skills: { creativity: 24, visual: 8 } }
    ],
    types: [
      { skills: ['visual', 'creativity'], title: '視覺創意大師型', en: 'Visual-Creative Master', desc: '你同時具備極高的視覺敏銳度與創意思維，能從使用者需求出發，創造出美觀且實用的數位產品體驗。' },
      { skills: ['visual'], title: '美感直覺敏銳型', en: 'Aesthetic-Intuitive Type', desc: '你對美感有天然的追求與辨識力，善於從視覺細節中發現問題，這是進入 UI/UX 領域的絕佳起點。' },
      { skills: ['research'], title: '洞察溝通型設計師', en: 'Insight-Driven Designer', desc: '你擅長與人溝通、洞察需求，具備 UX 設計師最核心的用戶同理心與研究能力。' },
      { skills: ['communication'], title: '洞察溝通型設計師', en: 'Insight-Driven Designer', desc: '你擅長與人溝通、洞察需求，具備 UX 設計師最核心的用戶同理心與研究能力。' },
      { skills: ['creativity'], title: '創意驅動型設計師', en: 'Creativity-Driven Designer', desc: '你具備跳脫框架的創意潛能，善於提出新穎的解決方案，是設計團隊中的靈感引擎。' },
      { skills: [], title: '跨域潛力型設計師', en: 'Cross-Domain Designer', desc: '你的多元背景與技能組合，讓你在 UI/UX 設計領域具有獨特的跨域思維優勢。' }
    ]
  },
  {
    key: 'graphicDesign', title: '平面設計師', titleEn: 'Graphic Designer',
    desc: '用畫面傳達訊息與品牌個性，也很適合從接案開始累積。',
    field: { design: 12, marketing: 8, student: 4 },
    skills: { visual: 13, creativity: 10, video: 7, writing: 3 },
    direction: { design: 13, content: 11 }, side: { brand: 12, portfolio: 4 },
    scores: [
      { label: '視覺美感', icon: 'eye-duotone', skills: { visual: 26, creativity: 8 } },
      { label: '創意發想', icon: 'lightbulb-duotone', skills: { creativity: 24, video: 8 } },
      { label: '訊息傳達', icon: 'megaphone-duotone', skills: { writing: 16, communication: 12 } },
      { label: '客戶溝通', icon: 'handshake-duotone', skills: { sales: 16, communication: 14 } }
    ],
    types: [
      { skills: ['visual', 'creativity'], title: '視覺敘事型設計師', en: 'Visual Storyteller', desc: '你有美感也有點子，能把一個想法變成讓人記得住的畫面。' },
      { skills: ['visual'], title: '美感直覺敏銳型', en: 'Aesthetic-Intuitive Type', desc: '你對美感有天然的辨識力，補上排版與字體的方法之後，作品會更穩定。' },
      { skills: ['video'], title: '動態影像型設計師', en: 'Motion-Minded Designer', desc: '你熟悉鏡頭與節奏，把這份感覺帶進平面與社群素材會很有特色。' },
      { skills: ['creativity'], title: '創意驅動型設計師', en: 'Creativity-Driven Designer', desc: '你的點子很多，學會工具之後就能把腦中的畫面做出來。' },
      { skills: ['writing'], title: '訊息傳達型設計師', en: 'Message-Driven Designer', desc: '你擅長用文字說重點，設計時也會先想清楚要傳達什麼。' },
      { skills: [], title: '跨域潛力型設計師', en: 'Cross-Domain Designer', desc: '你原本的工作經驗能幫你更懂客戶想說什麼，這是接案時的優勢。' }
    ]
  },
  {
    key: 'productStrategy', title: '產品經理', titleEn: 'Product Manager',
    desc: '決定做什麼、為什麼做，再帶著不同專業的人一起完成。',
    field: { marketing: 9, finance: 7, education: 6, tech: 5, medical: 5, other: 4 },
    skills: { 'project-mgmt': 13, communication: 8, research: 7, sales: 7, teaching: 4 },
    direction: { business: 16, teaching: 9 }, plan: 5, side: { startup: 10, course: 6 },
    scores: [
      { label: '專案推動', icon: 'list-checks-duotone', skills: { 'project-mgmt': 24 }, plan: 10 },
      { label: '溝通協調', icon: 'chats-circle-duotone', skills: { communication: 20, sales: 10, teaching: 8 } },
      { label: '市場洞察', icon: 'chart-scatter-duotone', skills: { research: 22, data: 12 } },
      { label: '商業思維', icon: 'coins-duotone', skills: { sales: 18, research: 6, 'problem-solving': 8 } }
    ],
    types: [
      { skills: ['project-mgmt', 'communication'], title: '團隊推進型產品經理', en: 'Team-Driving Manager', desc: '你能安排進度，也能把話說清楚，適合帶著不同專業的人一起往前走。' },
      { skills: ['project-mgmt'], title: '專案推動型產品經理', en: 'Execution-Focused Manager', desc: '你擅長把目標拆成可以執行的步驟，想法到你手上就會有進度。' },
      { skills: ['research'], title: '市場洞察型產品經理', en: 'Insight-Driven Manager', desc: '你會先看市場與使用者再做決定，能幫團隊把力氣花在對的地方。' },
      { skills: ['communication'], title: '溝通橋樑型產品經理', en: 'Bridge-Building Manager', desc: '你聽得懂不同立場的人在說什麼，適合當設計、工程與業務之間的橋樑。' },
      { skills: ['sales'], title: '商業敏銳型產品經理', en: 'Business-Minded Manager', desc: '你知道客戶願意為什麼付錢，這是規劃產品時最難補上的能力。' },
      { skills: [], title: '跨域潛力型產品經理', en: 'Cross-Domain Manager', desc: '你的多元背景讓你能從不同角度看產品，這正是產品經理需要的視野。' }
    ]
  }
]
