/** 平面設計的課程。欄位說明見 courses.js */
export default [
  /* ── 基礎 ── */
  {
    id: 61, level: '基礎', topic: '排版與字體', instructor: '許芷寧',
    title: '平面設計基礎與排版原理',
    description: '構圖法則、網格系統與版面配置的視覺邏輯',
    hours: 5, lessonCount: 14, priceValue: 590, rating: 4.6, students: 2120,
    photo: '1626785774573-4b799315345d',
    outcomes: ['用網格排出整齊的版面', '安排圖文的主次與留白', '說得出一張設計好在哪裡'],
    suits: ['常做簡報或海報，但排不好看', '想學設計，不知道從哪開始'],
    notFor: [{ who: '想先學軟體操作的人', instead: 62 }],
    requires: [], ready: '不需要美術底子',
    tools: 'Canva 或 Illustrator 都可以',
    work: '一張 A3 活動海報', practice: 60
  },
  {
    id: 62, level: '基礎', topic: '繪圖與影像', instructor: '許芷寧', framework: 'Illustrator',
    title: 'Adobe Illustrator 入門',
    description: '向量繪圖、路徑編輯、形狀建構與 Logo 設計基礎',
    hours: 6, lessonCount: 16, priceValue: 790, rating: 4.7, students: 2680, isHot: true,
    photo: '1572044162444-ad60f128bdea',
    outcomes: ['用鋼筆工具畫出順暢的線條', '用形狀組合出圖示與圖案', '完成一個簡單的 Logo'],
    suits: ['第一次學向量繪圖', '想自己做圖示或 Logo'],
    notFor: [{ who: '主要處理照片的人', instead: 63 }],
    requires: [], ready: '會用電腦就能開始',
    tools: 'Adobe Illustrator（付費，可用試用版），建議使用滑鼠',
    work: '一組圖示與個人 Logo', practice: 75
  },
  {
    id: 63, level: '基礎', topic: '繪圖與影像', instructor: '許芷寧', framework: 'Photoshop',
    title: 'Adobe Photoshop 影像處理',
    description: '圖層、遮罩、色彩校正與照片合成技巧',
    hours: 5, lessonCount: 14, priceValue: 690, rating: 4.6, students: 2450,
    photo: '1541462608143-67571c6738dd',
    outcomes: ['用圖層與遮罩修圖，不破壞原圖', '校正照片的色彩與亮度', '合成自然的情境圖'],
    suits: ['常要修圖的行銷或電商人員', '喜歡攝影，想學後製'],
    notFor: [{ who: '想畫 Logo 或圖示的人', instead: 62 }],
    requires: [], ready: '會用電腦就能開始',
    tools: 'Adobe Photoshop（付費，可用試用版）',
    work: '三張商品情境圖', practice: 75
  },
  /* ── 進階 ── */
  {
    id: 64, level: '進階', topic: '排版與字體', instructor: '許芷寧',
    title: '字體設計與 Typography',
    description: '字型分類、字距調整、字體配對與品牌字體運用策略',
    hours: 5, lessonCount: 13, priceValue: 1490, rating: 4.5, students: 1380,
    photo: '1618004912476-29818d81ae2e',
    outcomes: ['分辨常見字型的個性', '調整字距與行距，讓文字好讀', '替品牌建立字體規則'],
    suits: ['覺得自己的排版少了質感', '負責品牌文宣的設計師'],
    notFor: [{ who: '還不熟排版原理的人', instead: 61 }],
    requires: [61], ready: '做過幾張平面作品',
    tools: 'Illustrator 或 Figma',
    work: '一份品牌字體規範', practice: 55
  },
  {
    id: 65, level: '進階', topic: '品牌識別', instructor: '許芷寧', framework: 'Illustrator',
    title: '品牌識別設計系統',
    description: '從品牌定位到 VI 規範：Logo、色彩、輔助圖形與應用延伸',
    hours: 7, lessonCount: 18, priceValue: 1990, rating: 4.7, students: 1560, isNew: true,
    photo: '1609921212029-bb5a28e60960',
    outcomes: ['從品牌定位找到視覺方向', '設計 Logo 與輔助圖形', '整理成可以遵守的規範'],
    suits: ['想接品牌案的設計師', '要替公司統一形象'],
    notFor: [{ who: '還不會向量繪圖的人', instead: 62 }],
    requires: [61, 62], ready: '會 Illustrator 與排版',
    tools: 'Adobe Illustrator（付費，可用試用版）',
    work: '一份品牌識別規範', practice: 65
  },
  {
    id: 66, level: '進階', topic: '排版與字體', instructor: '許芷寧', framework: 'InDesign',
    title: 'InDesign 排版與印刷實務',
    description: '主版頁面、段落樣式、出血設定與印前輸出流程',
    hours: 6, lessonCount: 15, priceValue: 1690, rating: 4.5, students: 1120,
    photo: '1544716278-ca5e3f4abd8c',
    outcomes: ['用主版頁面管理多頁文件', '用樣式一次修改全部文字', '交出印刷廠可以用的檔案'],
    suits: ['要做型錄、手冊或刊物', '常被印刷廠退件的設計師'],
    notFor: [{ who: '主要做社群圖的人', instead: 68 }],
    requires: [61], ready: '懂基本的排版原理',
    tools: 'Adobe InDesign（付費，可用試用版）',
    work: '一本 16 頁的產品手冊', practice: 70
  },
  /* ── 實戰 ── */
  {
    id: 67, level: '實戰', topic: '品牌識別', instructor: '許芷寧', framework: 'Illustrator',
    title: '實戰：品牌全套視覺設計',
    description: '為虛擬品牌打造完整 CI：Logo、名片、信封、社群素材與品牌手冊',
    hours: 10, lessonCount: 24, priceValue: 4290, rating: 4.8, students: 1780, isHot: true,
    photo: '1558655146-d09347e92766',
    tags: ['Illustrator', 'Branding', 'Logo', 'Print'],
    outcomes: ['為虛擬品牌完成整套識別', '延伸到名片、信封與社群', '做出可以提案的品牌手冊'],
    suits: ['需要品牌作品的設計師', '想試著獨立接案'],
    notFor: [{ who: '還沒做過品牌識別的人', instead: 65 }],
    requires: [61, 62, 65], ready: '會 Illustrator，懂品牌識別',
    tools: 'Adobe Illustrator（付費，可用試用版）',
    work: '一套完整 CI 與品牌手冊', practice: 90
  },
  {
    id: 68, level: '實戰', topic: '繪圖與影像', instructor: '許芷寧', framework: 'Photoshop',
    title: '實戰：社群行銷素材設計',
    description: 'Instagram、Facebook 與 YouTube 縮圖的視覺策略與批量製作',
    hours: 7, lessonCount: 18, priceValue: 2990, rating: 4.6, students: 1920,
    photo: '1611162617213-7d7a39e9b1d7',
    tags: ['Photoshop', 'Social Media', 'Marketing', 'Template'],
    outcomes: ['規劃一致的社群視覺', '做出適合各平台的尺寸', '用範本快速大量製作'],
    suits: ['經營社群的小編與行銷人員', '想接社群素材的設計師'],
    notFor: [{ who: '還不會用 Photoshop 的人', instead: 63 }],
    requires: [61, 63, 64], ready: '會 Photoshop 與基本排版',
    tools: 'Adobe Photoshop（付費，可用試用版）',
    work: '一整個月的社群素材', practice: 90
  },
  {
    id: 69, level: '實戰', topic: '排版與字體', instructor: '許芷寧', framework: 'InDesign',
    title: '實戰：書籍封面與雜誌編排',
    description: '從概念發想到完稿輸出，完整走過出版品設計流程',
    hours: 8, lessonCount: 20, priceValue: 3490, rating: 4.5, students: 1050,
    photo: '1432888498266-38ffec3eaf0a',
    tags: ['InDesign', 'Photoshop', 'Editorial', 'Print'],
    outcomes: ['把內容轉成封面概念', '完成多頁的內頁編排', '輸出可以送印的完稿'],
    suits: ['喜歡書籍與刊物的設計師', '想要出版類的作品'],
    notFor: [{ who: '還不會用 InDesign 的人', instead: 66 }],
    requires: [61, 63, 66], ready: '會 InDesign 與影像處理',
    tools: 'Adobe InDesign、Photoshop（付費，可用試用版）',
    work: '一本刊物的封面與內頁', practice: 90
  }
]
