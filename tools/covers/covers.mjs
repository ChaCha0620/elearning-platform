/**
 * 83 張課程封面的文案與版型。一門課一列：
 *   title  每行最多 8 個字，用 [ ] 框住要強調的字　sub 一句話說明學完會什麼
 *   logos  工具標誌（logos.mjs 裡的名稱）　side 文字在左（預設）、right 右、top 上面置中
 *   style  版型：block 強調行加色塊（on 是色塊的顏色）、line 標題下加細線、serif 用明體　ink／hi 文字色與強調色
 *   extra  標題下方的裝飾　ui 要貼進螢幕的畫面（ui.mjs）
 *   自動排版不合意時才需要：shift 照片往外移幾像素、width 標題最寬多少、size 標題最大字級、
 *   veil 暗角濃度（0–1）、tint 暗角顏色、bottom 下方留白多少（桌面的高度）
 *   focus 縮圖取哪裡：[中心 x, 中心 y, 寬]，都是 0–1（平常由 focus.py 找臉）
 */
const W = '#fff', K = '#10233D', Y = '#FFD23F'
export const covers = {
  /* 前端 */
  1: { title: ['網頁切版', '[從零開始]'], sub: '看著設計稿，親手切出一頁', logos: ['html5', 'css'], ink: K, hi: '#1F5FBF', style: 'block', on: W, shift: 96, width: 430 },
  2: { title: ['JavaScript', '[核心觀念]'], sub: '變數到 async / await，一次搞懂', logos: ['js'], ink: K, hi: K, style: 'block', on: Y },
  3: { title: ['React', '[元件開發]'], sub: '做出會新增、會篩選的待辦清單', logos: ['react'], ink: K, hi: '#1F6FD0', side: 'right' },
  20: { title: ['Vue', '[元件開發]'], sub: '資料一改，畫面就變', logos: ['vue'], ink: '#0B4A3C', hi: '#0D8A5F', style: 'block', on: W },
  21: { title: ['Tailwind CSS', '[快速切版]'], sub: '不再煩惱 class 怎麼取名', logos: ['tailwind'], ink: '#0A3540', hi: Y, side: 'right', style: 'block', on: '#0A3540' },
  22: { title: ['Bootstrap', '[響應式網頁]'], sub: '手機、平板、電腦都好看', logos: ['bootstrap'], ink: K, hi: '#5B21B6', ui: ['wide', 'tablet', 'small'], side: 'top' },
  4: { title: ['CSS 動畫', '[與架構]'], sub: '順暢的動態，整齊的樣式', logos: ['css'], ink: W, hi: '#7FD8FF', shift: 60 },
  5: { title: ['React', '[狀態管理]', '與架構'], sub: 'Context、Redux、Zustand 怎麼選', logos: ['react'], ink: W, hi: '#7FE0FF' },
  6: { title: ['前端效能優化', '[與自動部署]'], sub: '開得快，推上去就上線', logos: ['lighthouse', 'githubactions'], ink: W, hi: '#5FF0B0' },
  7: { title: ['TypeScript', '[型別實務]'], sub: '寫的當下，就抓到錯誤', logos: ['ts'], ink: W, hi: K, style: 'block', on: Y },
  23: { title: ['Vue 進階', '[Composables]', '[× Pinia]'], sub: '把重複的邏輯抽出來', logos: ['vue', 'pinia'], ink: W, hi: '#FFE27A', side: 'right', shift: 100 },
  24: { title: ['Next.js', '[全端網站]'], sub: '做得出來，也搜尋得到', logos: ['nextjs'], ink: W, hi: '#8CC2FF', style: 'line' },
  25: { title: ['Nuxt', '[全端網站]'], sub: '用 Vue 做出會被找到的網站', logos: ['nuxt'], ink: W, hi: '#6BF5AE' },
  79: { title: ['AI', '[協作開發]'], sub: '會拆任務、會審查，才不會失控', logos: ['git'], ink: W, hi: '#C9B6FF', side: 'right', style: 'line', width: 540, bottom: 130 },
  8: { title: ['電商平台', '[全端開發]'], sub: '商品、購物車、結帳到後台', logos: ['react', 'nodejs', 'mongodb'], ink: W, hi: Y, ui: 'shop' },
  9: { title: ['即時聊天室', '[開發實戰]'], sub: '多人在線、通知、已讀', logos: ['react', 'socketio'], ink: W, hi: '#FFC46B', ui: 'chat', shift: 76 },
  10: { title: ['團隊看板', '[工具開發]'], sub: '拖曳排序、多人同時編輯', logos: ['react', 'supabase'], ink: W, hi: Y, ui: 'kanban', veil: 0.25 },
  26: { title: ['圖片社群', '[平台開發]'], sub: '發文、按讚、追蹤', logos: ['vue', 'firebase'], ink: W, hi: '#FFE27A', ui: 'photos', shift: 90, width: 500, tint: '#3B1D45' },
  27: { title: ['線上學習', '[平台開發]'], sub: '購課、上課、自動排課', logos: ['vue', 'pinia'], ink: K, hi: '#1F5FBF', ui: 'learn', shift: 0, bottom: 205, size: 94, veil: 0.25 },
  28: { title: ['部落格', '[CMS 開發]'], sub: '自己寫文章，自己管後台', logos: ['nextjs'], ink: W, hi: '#FFCF8A', ui: 'blog', shift: 70, width: 500, tint: '#0F2A48', veil: 0.92 },
  29: { title: ['餐廳訂位', '[點餐系統]'], sub: '手機訂位、點餐、看訂單', logos: ['react'], ink: W, hi: '#FFB84D', ui: 'food' },
  30: { title: ['個人作品集', '[網站]'], sub: '讓別人搜尋得到你', logos: ['nuxt'], ink: K, hi: '#1F5FBF', ui: 'folio' },
  /* UI/UX */
  11: { title: ['UI / UX', '[設計入門]'], sub: '完成一份 App 改善提案', logos: ['figma'], ink: '#3A1F80', hi: '#6B35D9', style: 'block', on: W },
  12: { title: ['Figma', '[介面設計]'], sub: '從零畫出三個 App 畫面', logos: ['figma'], ink: '#2B1657', hi: W, style: 'block', on: '#2B1657', shift: 90, width: 500 },
  13: { title: ['設計原則', '[與色彩]'], sub: '找出畫面怪在哪，把它改好', logos: ['figma'], ink: K, hi: '#D4326F' },
  31: { title: ['UX 寫作', '[一看就懂]'], sub: '按鈕、表單、錯誤訊息怎麼寫', ink: W, hi: '#FFDF9E', side: 'right', style: 'serif', tint: '#4A2140', veil: 0.85 },
  32: { title: ['使用者研究', '[方法]'], sub: '會訪談，也會把結果說清楚', ink: '#33215F', hi: '#6B35D9', style: 'serif', shift: 80, width: 500 },
  33: { title: ['線框圖', '[與資訊架構]'], sub: '先排好內容，再畫畫面', logos: ['figma'], ink: '#2B1657', hi: Y, style: 'block', on: '#4A1FA8' },
  14: { title: ['互動原型', '[易用性測試]'], sub: '做出來，找人測，再改', logos: ['figma'], ink: '#2B1657', hi: Y, style: 'block', on: '#4A1FA8', focus: [0.76, 0.42, 0.56] },
  15: { title: ['設計系統', '[Design System]'], sub: '顏色、字級、元件，一套規則', logos: ['figma'], ink: W, hi: '#FFD9A0', shift: 120, width: 500 },
  16: { title: ['Figma 進階', '[變數與交付]'], sub: '少畫重複的稿，順利交給工程師', logos: ['figma'], ink: W, hi: Y },
  34: { title: ['動態設計', '[與微互動]'], sub: '按鈕有回饋，換頁有脈絡', logos: ['aftereffects'], ink: W, hi: '#FF9BE8', side: 'right', style: 'line', focus: [0.32, 0.38, 0.56] },
  35: { title: ['無障礙', '[設計]'], sub: '讓更多人，都能用你的作品', ink: '#33215F', hi: '#6B35D9', style: 'serif' },
  36: { title: ['設計思考', '[工作坊]'], sub: '把便利貼，變成做得出來的題目', ink: '#33215F', hi: '#E0533D', style: 'block', on: W, bottom: 105 },
  37: { title: ['iOS × Android', '[介面設計]'], sub: '一個 App，兩個平台都順手', logos: ['apple', 'android'], ink: W, hi: Y, ui: ['ios', 'android'], tint: '#2C1163', veil: 0.7, shift: 96, width: 520 },
  17: { title: ['App', '[重新設計]'], sub: '從訪談到高保真原型', logos: ['figma'], ink: W, hi: '#FFB3D1', ui: ['before', 'after'] },
  18: { title: ['SaaS', '[儀表板設計]'], sub: '一堆數字，一眼看懂', logos: ['figma'], ink: W, hi: '#B9A5FF', ui: 'dash', width: 470, shift: 125 },
  19: { title: ['品牌官網', '[設計]'], sub: '把特色排成會想行動的一頁', logos: ['figma'], ink: '#4A3020', hi: '#A23C10', ui: 'brand', style: 'serif' },
  38: { title: ['購物 App', '[設計]'], sub: '逛、選、結帳到售後，不中斷', logos: ['figma'], ink: '#2B1657', hi: '#6D28D9', ui: 'mall', shift: 200, width: 510, tint: '#EEE6FF', veil: 0.8 },
  39: { title: ['Design Sprint', '[產品衝刺]'], sub: '五天，從點子到真實回饋', logos: ['figma'], ink: W, hi: Y, shift: 125, width: 510 },
  40: { title: ['健康照護', '[App 設計]'], sub: '長輩也看得清楚、敢放心填', logos: ['figma'], ink: '#33215F', hi: '#6B35D9', ui: 'health' },
  41: { title: ['設計作品集', '[與面試]'], sub: '挑對作品，說得出你的設計', ink: W, hi: '#FFD9A0', style: 'serif', shift: 80, width: 530 },
  42: { title: ['用 AI 加速', '[介面設計]'], sub: '發想、產出、整理，由你把關', logos: ['figma'], ink: W, hi: '#8FF0E0', side: 'right', style: 'line' },
  /* 後端 */
  43: { title: ['Node.js', '[後端入門]'], sub: '寫出第一組留言板 API', logos: ['nodejs'], ink: '#0B3D2E', hi: '#0D7A54', style: 'block', on: W },
  44: { title: ['SQL 資料庫', '[設計與查詢]'], sub: '自己撈得出想要的資料', logos: ['postgresql'], ink: '#0B3D2E', hi: '#0D8361', side: 'right', shift: 125 },
  45: { title: ['RESTful', '[API 設計]'], sub: '一看就懂，改版也不怕', logos: ['postman'], ink: '#063B33', hi: Y, style: 'block', on: '#0B4A3F' },
  46: { title: ['登入與權限', '[JWT × OAuth]'], sub: '做出安全的會員系統', logos: ['jwt', 'google'], ink: W, hi: '#FFD27A' },
  47: { title: ['Docker', '[與自動部署]'], sub: '一個指令，啟動整個專案', logos: ['docker', 'githubactions'], ink: '#0C2C3C', hi: '#8E2410', bottom: 243, shift: 0, veil: 0.15, size: 84 },
  48: { title: ['MongoDB', '[資料建模]'], sub: '查得快，也改得動', logos: ['mongodb'], ink: W, hi: '#7BE8A8' },
  80: { title: ['串接大型', '[語言模型]', 'API'], sub: '會回答，也顧好費用與安全', logos: ['nodejs'], ink: W, hi: '#7FF5D0', side: 'right', style: 'line' },
  49: { title: ['電商後端', '[API 實作]'], sub: '商品、訂單、金流都齊全', logos: ['nodejs', 'stripe'], ink: W, hi: '#FFC46B' },
  50: { title: ['即時通知', '[系統]'], sub: '立刻收到，斷線也補得回來', logos: ['nodejs', 'redis'], ink: W, hi: '#7FF5D0', ui: 'push' },
  51: { title: ['微服務', '[架構拆分]'], sub: '一個大系統，拆成三個服務', logos: ['docker', 'rabbitmq'], ink: W, hi: '#6BF5AE', style: 'line' },
  /* 資料 */
  52: { title: ['Python', '[入門]'], sub: '寫出會整理檔案的小幫手', logos: ['python'], ink: '#1B2470', hi: '#3340C8', style: 'block', on: Y, shift: 118 },
  53: { title: ['統計與', '[資料視覺化]'], sub: '看懂數字，畫成看得懂的圖', logos: ['python'], ink: '#1B2470', hi: '#4F5BEB', side: 'right', extra: 'charts', shift: 165, width: 496, focus: [0.36, 0.33, 0.56] },
  54: { title: ['Pandas', '[資料處理]'], sub: '亂七八糟的表格，整理好', logos: ['pandas'], ink: W, hi: Y, shift: 100, bottom: 138, size: 112, tint: '#1B2C5E', veil: 0.9, focus: [0.74, 0.45, 0.58] },
  55: { title: ['機器學習', '[實作]'], sub: '訓練模型，也判斷可不可信', logos: ['scikitlearn'], ink: W, hi: Y, style: 'block', on: '#1B2470' },
  56: { title: ['深度學習', '[PyTorch 入門]'], sub: '親手訓練會看圖的模型', logos: ['pytorch'], ink: W, hi: '#A9B4FF', side: 'right', style: 'line' },
  57: { title: ['SQL 分析', '[與資料倉儲]'], sub: '排名、趨勢、留存都寫得出來', logos: ['postgresql'], ink: W, hi: '#A9C8FF' },
  58: { title: ['電商顧客', '[行為分析]'], sub: '從交易紀錄找出好客人', logos: ['python', 'pandas'], ink: '#1B2470', hi: '#3340C8' },
  59: { title: ['評論分析', '[問答機器人]'], sub: '讀懂評論，依文件回答', logos: ['python'], ink: W, hi: Y, ui: 'bot', focus: [0.76, 0.36, 0.6] },
  60: { title: ['KPI 儀表板', '[與自動週報]'], sub: '不再每週手動做報表', logos: ['python', 'streamlit'], ink: W, hi: '#A9C8FF', ui: 'kpi', width: 496, shift: 104 },
  /* 平面 */
  61: { title: ['平面設計', '[與排版]'], sub: '完成你的第一張 A3 海報', logos: ['illustrator'], ink: '#7E1A44', hi: '#B31B5C', ui: 'poster' },
  62: { title: ['Illustrator', '[向量繪圖]'], sub: '從鋼筆工具，畫到自己的 Logo', logos: ['illustrator'], ink: '#5A1230', hi: '#5A1230', side: 'right', style: 'block', on: W },
  63: { title: ['Photoshop', '[影像處理]'], sub: '修圖、去背、合成', logos: ['photoshop'], ink: '#5E0F35', hi: '#C2185B', shift: 70, width: 530 },
  64: { title: ['字體與', '[Typography]'], sub: '挑對字，排好字', logos: ['illustrator'], ink: '#FFE9D6', hi: '#FFB08A', style: 'serif' },
  65: { title: ['品牌識別', '[設計]'], sub: '從定位，做到使用規範', logos: ['illustrator'], ink: '#5A0F33', hi: '#A6155A', shift: 165, width: 470, veil: 0.8 },
  66: { title: ['InDesign', '[與印刷]'], sub: '交出印刷廠不會退的檔案', logos: ['indesign'], ink: W, hi: '#FFB3D0', shift: 30, width: 512 },
  83: { title: ['生成式 AI', '[影像設計]'], sub: '產生素材，修成能交件的作品', logos: ['photoshop'], ink: W, hi: '#FFC0D9', side: 'right', style: 'line', width: 500, shift: 125 },
  67: { title: ['品牌', '[全套視覺]'], sub: '從 Logo 做到品牌手冊', logos: ['illustrator'], ink: W, hi: '#FFD0A0', shift: 70, width: 500 },
  68: { title: ['社群行銷', '[素材設計]'], sub: '一次做完一整個月', logos: ['photoshop'], ink: '#7E1A44', hi: '#C81E66', ui: 'social', style: 'block', on: W },
  69: { title: ['書封與雜誌', '[編排設計]'], sub: '完成一本真正的刊物', logos: ['indesign', 'photoshop'], ink: '#FFE9D6', hi: '#FFB08A', ui: 'book', style: 'serif', bottom: 196, size: 98, focus: [0.735, 0.4, 0.62] },
  /* 產品 */
  70: { title: ['產品經理', '[入門]'], sub: '畫出第一張產品路線圖', ink: '#4A2A05', hi: '#4A2A05', style: 'block', on: W },
  71: { title: ['市場研究', '[與競品分析]'], sub: '看懂對手，找到切入點', ink: '#4A2A05', hi: '#B4540A', side: 'right', style: 'serif', shift: 45, width: 466, focus: [0.29, 0.47, 0.57] },
  72: { title: ['需求文件', '[與 User Story]'], sub: '寫成工程師看得懂的規格', logos: ['jira', 'notion'], ink: '#4A2A05', hi: '#8F3D00' },
  81: { title: ['AI 流程', '[自動化]'], sub: '不寫程式，重複的事交出去', ink: '#3E1C00', hi: '#FFD84A', style: 'block', on: '#3E1C00', veil: 1, shift: 62, width: 500, focus: [0.7, 0.6, 0.6] },
  82: { title: ['規劃 AI', '[產品功能]'], sub: '該不該用，出錯怎麼辦', ink: W, hi: '#FFE27A', style: 'serif', tint: '#5E1F10', veil: 0.88, shift: 84, width: 530 },
  73: { title: ['數據驅動', '[決策]'], sub: '訂對指標，找出流失點', logos: ['ga4'], ink: '#4A2A05', hi: '#4A2A05', style: 'block', on: W },
  74: { title: ['產品成長', '[策略]'], sub: '找出卡住成長的那一步', ink: '#4A2A05', hi: '#9A4A06', style: 'serif', veil: 0.2, shift: 40, width: 458, focus: [0.56, 0.62, 0.6] },
  75: { title: ['敏捷', '[與 Scrum]'], sub: '每兩週，都交得出東西', logos: ['jira', 'trello'], ink: '#4A2A05', hi: '#B84300', veil: 0.3, shift: 125, width: 440 },
  76: { title: ['從零到一', '[打造 MVP]'], sub: '縮小點子，找真人驗證', ink: W, hi: '#FFC46B' },
  77: { title: ['SaaS', '[產品策略]'], sub: '訂出合理方案，留住客戶', ink: W, hi: '#FFC46B', style: 'serif', shift: 112, width: 490 },
  78: { title: ['產品路線圖', '[與跨部門溝通]'], sub: '排得出順序，也說服得了人', ink: W, hi: '#FFC46B', side: 'right', style: 'serif', veil: 0.62 }
}
