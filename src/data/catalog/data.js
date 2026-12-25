/** 資料科學的課程。欄位說明見 courses.js */
export default [
  /* ── 基礎 ── */
  {
    id: 52, level: '基礎', topic: 'Python 與資料處理', instructor: '黃冠廷', framework: 'Python',
    title: 'Python 入門',
    description: '從第一行程式開始，寫出能幫你整理檔案的小幫手',
    covers: 'Python 程式設計：變數、迴圈、函式與模組',
    hours: 6, lessonCount: 16, rating: 4.8, students: 3450,
    outcomes: ['寫出會判斷與重複執行的程式', '把常用動作整理成函式', '讀寫檔案，把小工作自動化'],
    suits: ['沒寫過程式，想從 Python 開始', '想把重複工作自動化的上班族'],
    notFor: [{ who: '已經會寫 Python 的人', instead: 54 }],
    requires: [], ready: '會用電腦就能開始',
    tools: 'Python、VS Code 或 Google Colab（免費）',
    work: '自動整理檔案的小程式', practice: 70
  },
  {
    id: 53, level: '基礎', topic: '統計與視覺化', instructor: '黃冠廷', framework: 'Python',
    title: '統計與資料視覺化',
    description: '看懂數字在說什麼，並畫成別人也看得懂的圖',
    covers: '描述統計、機率分佈、Matplotlib 與 Seaborn 圖表',
    hours: 5, lessonCount: 14, rating: 4.6, students: 2180,
    outcomes: ['用平均與分散程度描述資料', '看出抽樣與機率的陷阱', '選對圖表並畫得清楚'],
    suits: ['看得懂數字，但不會說故事', '準備學機器學習'],
    notFor: [{ who: '只想查資料、不想寫程式的人', instead: 44 }],
    requires: [52], ready: '會寫簡單的 Python',
    tools: 'Google Colab（免費）',
    work: '一份有圖表的分析報告', practice: 55
  },
  {
    id: 54, level: '基礎', topic: 'Python 與資料處理', instructor: '黃冠廷', framework: 'Python',
    title: 'Pandas 資料處理',
    description: '把亂七八糟的表格，整理成可以分析的資料',
    covers: 'DataFrame 操作、缺失值處理、合併與樞紐分析表',
    hours: 5, lessonCount: 13, rating: 4.7, students: 2560,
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
    title: '機器學習實作',
    description: '用 Scikit-learn 訓練模型，並判斷它可不可信',
    covers: '迴歸、分類、聚類與模型評估',
    hours: 7, lessonCount: 18, rating: 4.7, students: 1780,
    outcomes: ['把問題轉成分類或迴歸', '訓練並比較不同的模型', '用正確的指標判斷好壞'],
    suits: ['會處理資料，想開始做預測', '想了解模型怎麼運作的工程師'],
    notFor: [{ who: '還不熟資料處理的人', instead: 54 }],
    requires: [52, 53, 54], ready: '會 Pandas 與基礎統計',
    tools: 'Google Colab（免費）',
    work: '一個預測模型與評估報告', practice: 60
  },
  {
    id: 56, level: '進階', topic: '機器學習', instructor: '黃冠廷', framework: 'PyTorch',
    title: '深度學習入門：PyTorch',
    description: '親手訓練一個看得懂圖片的模型',
    covers: '神經網路、CNN、注意力機制與訓練調參',
    hours: 8, lessonCount: 20, rating: 4.6, students: 1450, isNew: true,
    outcomes: ['建立並訓練神經網路', '用 CNN 辨識圖片', '判斷過度訓練並調整參數'],
    suits: ['學過機器學習，想處理影像或文字', '想進入 AI 領域的工程師'],
    notFor: [{ who: '還沒學過機器學習的人', instead: 55 }, { who: '想直接串接現成模型的人', instead: 80 }],
    requires: [52, 55], ready: '會用 Scikit-learn 訓練模型',
    tools: 'Google Colab（免費 GPU 額度）',
    work: '一個圖片分類模型', practice: 60
  },
  {
    id: 57, level: '進階', topic: '統計與視覺化', instructor: '黃冠廷', framework: 'PostgreSQL',
    title: 'SQL 分析與資料倉儲',
    description: '寫得出排名、趨勢與留存，規劃好用的報表資料',
    covers: 'SQL 進階分析：視窗函數、CTE、ETL 與維度建模',
    hours: 6, lessonCount: 15, rating: 4.5, students: 1320,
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
    title: '電商顧客行為分析',
    description: '從交易紀錄找出好客人，提出可以執行的行銷建議',
    covers: '用戶行為分析：資料清洗、RFM 模型與購買預測',
    hours: 9, lessonCount: 22, rating: 4.7, students: 1560,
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
    title: '評論分析與問答機器人',
    description: '讓電腦讀懂評論，並做出會依據文件回答的機器人',
    covers: '自然語言處理（NLP）、情感分析、語意搜尋與 RAG 聊天機器人',
    hours: 10, lessonCount: 24, rating: 4.8, students: 1380, isNew: true,
    tags: ['Python', 'NLP', 'Transformers', 'RAG'],
    outcomes: ['把文字整理成模型看得懂的資料', '做出評論的情感分析', '做出會依據文件、附上來源的問答機器人'],
    suits: ['想處理評論、客服等文字資料', '想做出能回答公司文件的 AI 助理'],
    notFor: [{ who: '還沒學過機器學習的人', instead: 55 }],
    requires: [52, 54, 55], ready: '會訓練基本的分類模型',
    tools: 'Google Colab（免費）',
    work: '情感分析工具與問答機器人', practice: 90
  },
  {
    id: 60, level: '實戰', topic: '統計與視覺化', instructor: '黃冠廷', framework: 'Python',
    title: 'KPI 儀表板與自動週報',
    description: '做出會自己更新的儀表板，不再每週手動做報表',
    covers: 'Streamlit、Plotly 資料視覺化、KPI 追蹤與自動報表',
    hours: 8, lessonCount: 20, rating: 4.6, students: 1240,
    tags: ['Python', 'Streamlit', 'Plotly', 'Dashboard'],
    outcomes: ['選出主管真正在意的指標', '做出可以互動的儀表板', '讓週報自動產生'],
    suits: ['每週手動做報表的人', '想把分析結果做成產品'],
    notFor: [{ who: '還不會畫圖表的人', instead: 53 }],
    requires: [52, 53, 54], ready: '會 Pandas 與基本圖表',
    tools: 'Python、Streamlit（免費）',
    work: '自動更新的 KPI 儀表板', practice: 90
  }
]
