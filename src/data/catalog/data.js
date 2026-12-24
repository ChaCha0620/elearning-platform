/** 資料科學的課程。欄位說明見 courses.js */
export default [
  /* ── 基礎 ── */
  {
    id: 52, level: '基礎', topic: 'Python 與資料處理', instructor: '黃冠廷', framework: 'Python',
    title: 'Python 程式設計入門',
    description: '變數、迴圈、函式與模組，為資料科學打下程式基礎',
    hours: 6, lessonCount: 16, priceValue: 890, rating: 4.8, students: 3450, isHot: true,
    photo: '1526379095098-d400fd0bf935',
    outcomes: ['寫出會判斷與重複執行的程式', '把常用動作整理成函式', '讀寫檔案，把小工作自動化'],
    suits: ['沒寫過程式，想從 Python 開始', '想把重複工作自動化的上班族'],
    notFor: [{ who: '已經會寫 Python 的人', instead: 54 }],
    requires: [], ready: '會用電腦就能開始',
    tools: 'Python、VS Code 或 Google Colab（免費）',
    work: '自動整理檔案的小程式', practice: 70
  },
  {
    id: 53, level: '基礎', topic: '統計與視覺化', instructor: '黃冠廷', framework: 'Python',
    title: '統計學與資料視覺化',
    description: '描述統計、機率分佈與 Matplotlib / Seaborn 圖表實作',
    hours: 5, lessonCount: 14, priceValue: 690, rating: 4.6, students: 2180,
    photo: '1551288049-bebda4e38f71',
    outcomes: ['用平均與分散程度描述資料', '看出抽樣與機率的陷阱', '選對圖表並畫得清楚'],
    suits: ['看得懂數字，但不會說故事', '準備學機器學習'],
    notFor: [{ who: '只想查資料、不想寫程式的人', instead: 44 }],
    requires: [52], ready: '會寫簡單的 Python',
    tools: 'Google Colab（免費）',
    work: '一份有圖表的分析報告', practice: 55
  },
  {
    id: 54, level: '基礎', topic: 'Python 與資料處理', instructor: '黃冠廷', framework: 'Python',
    title: 'Pandas 資料處理與清洗',
    description: 'DataFrame 操作、缺失值處理、合併與樞紐分析表',
    hours: 5, lessonCount: 13, priceValue: 690, rating: 4.7, students: 2560,
    photo: '1509228468518-180dd4864904',
    outcomes: ['讀入並檢查常見格式的資料', '處理缺漏、重複與錯誤', '合併多張表並做出樞紐分析'],
    suits: ['用 Excel 處理大量資料很吃力', '想當資料分析師'],
    notFor: [{ who: '還不會 Python 的人', instead: 52 }],
    requires: [52], ready: '會寫 Python 函式與迴圈',
    tools: 'Google Colab（免費）',
    work: '一份清洗完成的資料集', practice: 75
  },
  /* ── 進階 ── */
  {
    id: 55, level: '進階', topic: '機器學習', instructor: '黃冠廷', framework: 'Python',
    title: '機器學習：Scikit-learn 建模',
    description: '監督式與非監督式學習：迴歸、分類、聚類與模型評估',
    hours: 7, lessonCount: 18, priceValue: 2190, rating: 4.7, students: 1780, isHot: true,
    photo: '1555949963-aa79dcee981c',
    outcomes: ['把問題轉成分類或迴歸', '訓練並比較不同的模型', '用正確的指標判斷好壞'],
    suits: ['會處理資料，想開始做預測', '想了解模型怎麼運作的工程師'],
    notFor: [{ who: '還不熟資料處理的人', instead: 54 }],
    requires: [52, 53, 54], ready: '會 Pandas 與基礎統計',
    tools: 'Google Colab（免費）',
    work: '一個預測模型與評估報告', practice: 60
  },
  {
    id: 56, level: '進階', topic: '機器學習', instructor: '黃冠廷', framework: 'TensorFlow',
    title: '深度學習：TensorFlow 與 Keras',
    description: '神經網路架構、CNN、RNN 與模型訓練調參實務',
    hours: 8, lessonCount: 20, priceValue: 2490, rating: 4.6, students: 1450, isNew: true,
    photo: '1620712943543-bcc4688e7485',
    outcomes: ['建立並訓練神經網路', '用 CNN 辨識圖片', '判斷過度訓練並調整參數'],
    suits: ['學過機器學習，想處理影像或文字', '想進入 AI 領域的工程師'],
    notFor: [{ who: '還沒學過機器學習的人', instead: 55 }],
    requires: [52, 55], ready: '會用 Scikit-learn 訓練模型',
    tools: 'Google Colab（免費 GPU 額度）',
    work: '一個圖片分類模型', practice: 60
  },
  {
    id: 57, level: '進階', topic: '統計與視覺化', instructor: '黃冠廷', framework: 'PostgreSQL',
    title: 'SQL 進階分析與資料倉儲',
    description: '視窗函數、CTE、ETL 流程與維度建模概念',
    hours: 6, lessonCount: 15, priceValue: 1690, rating: 4.5, students: 1320,
    photo: '1543286386-713bdd548da4',
    outcomes: ['用視窗函數算出排名與趨勢', '把複雜查詢整理成好讀的 CTE', '規劃適合分析的資料表'],
    suits: ['會 SQL，想做更深入的分析', '要建立報表資料來源'],
    notFor: [{ who: '還沒寫過 SQL 的人', instead: 44 }],
    requires: [44], ready: '會 JOIN 與群組查詢',
    tools: 'PostgreSQL（免費）',
    work: '一組可以重複使用的分析查詢', practice: 65
  },
  /* ── 實戰 ── */
  {
    id: 58, level: '實戰', topic: 'Python 與資料處理', instructor: '黃冠廷', framework: 'Python',
    title: '實戰：電商用戶行為分析',
    description: '從資料清洗到 RFM 模型，用 Python 分析顧客價值與購買預測',
    hours: 9, lessonCount: 22, priceValue: 3790, rating: 4.7, students: 1560,
    photo: '1526628953301-3e589a6a8b74',
    tags: ['Python', 'Pandas', 'Scikit-learn', 'Data Viz'],
    outcomes: ['從原始紀錄找出有用的欄位', '用 RFM 將顧客分群', '提出可以執行的行銷建議'],
    suits: ['想要分析作品的轉職者', '電商或行銷團隊的分析人員'],
    notFor: [{ who: '還不熟資料清洗的人', instead: 54 }],
    requires: [52, 53, 54], ready: '會 Pandas 與基礎統計',
    tools: 'Google Colab（免費）',
    work: '一份顧客分群與建議報告', practice: 90
  },
  {
    id: 59, level: '實戰', topic: '機器學習', instructor: '黃冠廷', framework: 'Python',
    title: '實戰：自然語言處理 (NLP)',
    description: '文本前處理、情感分析與聊天機器人建構',
    hours: 10, lessonCount: 24, priceValue: 4490, rating: 4.8, students: 1380, isNew: true,
    photo: '1677442135136-760c813028c0',
    tags: ['Python', 'NLP', 'Transformers', 'spaCy'],
    outcomes: ['把文字整理成模型看得懂的資料', '做出評論的情感分析', '做出可以對話的簡單機器人'],
    suits: ['想處理評論、客服等文字資料', '對聊天機器人有興趣'],
    notFor: [{ who: '還沒學過機器學習的人', instead: 55 }],
    requires: [52, 54, 55], ready: '會訓練基本的分類模型',
    tools: 'Google Colab（免費）',
    work: '情感分析工具與聊天機器人', practice: 90
  },
  {
    id: 60, level: '實戰', topic: '統計與視覺化', instructor: '黃冠廷', framework: 'Python',
    title: '實戰：資料儀表板與商業報表',
    description: '用 Streamlit + Plotly 構建互動式儀表板，自動產出週報與 KPI 追蹤',
    hours: 8, lessonCount: 20, priceValue: 3490, rating: 4.6, students: 1240,
    photo: '1504868584819-f8e8b4b6d7e3',
    tags: ['Python', 'Streamlit', 'Plotly', 'Dashboard'],
    outcomes: ['選出主管真正在意的指標', '做出可以互動的儀表板', '讓週報自動產生'],
    suits: ['每週手動做報表的人', '想把分析結果做成產品'],
    notFor: [{ who: '還不會畫圖表的人', instead: 53 }],
    requires: [52, 53, 54], ready: '會 Pandas 與基本圖表',
    tools: 'Python、Streamlit（免費）',
    work: '自動更新的 KPI 儀表板', practice: 90
  }
]
