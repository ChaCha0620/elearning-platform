/**
 * 講師（示範資料）：姓名與教法是虛構的，照片由 AI 產生，不是真實人物。
 * 選課時最需要知道的是擅長什麼、怎麼教、適合誰，所以不列無法查證的經歷。
 *   id     網址與照片檔名（public/instructors/<id>.webp、<id>-s.webp）
 *   steps  一章通常怎麼進行　instead 什麼樣的人換一位更好　start 建議從哪一門開始（課程 id）
 */
import { courses, levels } from './courses.js'

export const paces = [
  { name: '慢', label: '慢慢帶', desc: '每一步都有示範與練習' },
  { name: '適中', label: '節奏適中', desc: '觀念和實作各半' },
  { name: '快', label: '節奏快', desc: '直接進到問題，基礎不重講' }
]

export const instructors = {
  林曉涵: {
    id: 'lin', color: '#4A7C59', focus: '網頁切版、設計入門',
    style: '每一步都先示範再練習，專有名詞第一次出現一定解釋。', pace: '慢', suits: '第一次學、怕跟不上的人',
    quote: '看不懂不是你的問題，是我還沒講清楚。',
    about: '曉涵的課是替完全沒碰過的人準備的。示範完一定留時間讓你自己做一次，常卡住的地方也會先提醒。',
    steps: ['先看示範，知道要做出什麼', '停下來，自己做一次', '對照常見錯誤，把它修好'],
    instead: { text: '已經會切版，想快一點學到進階的做法', name: '王俊傑' }, start: 1
  },
  陳建宏: {
    id: 'chen', color: '#3672B5', focus: 'JavaScript、React',
    style: '先講為什麼，再用小專案驗證；常比較不同寫法的取捨。', pace: '適中', suits: '想搞懂原理的人',
    quote: '會寫之前，先知道為什麼要這樣寫。',
    about: '同一個功能，建宏常用兩種寫法各做一次，再比較差在哪裡。上完你會自己做選擇，不是照著抄。',
    steps: ['先講這個做法要解決什麼', '用小專案試一次', '換另一種寫法，比較取捨'],
    instead: { text: '想先做出成品，原理之後再慢慢補', name: '王俊傑' }, start: 2
  },
  王俊傑: {
    id: 'wang', color: '#0E7490', focus: 'TypeScript、Vue、前端工程',
    style: '直接從真實專案的問題切入，節奏較快。', pace: '快', suits: '已經有基礎、想馬上用在工作的人',
    quote: '工作上會遇到的問題，就是最好的教材。',
    about: '俊傑的課從一個專案裡的問題開始，邊解決邊帶出需要的觀念。節奏比較快，寫過一點程式會比較好跟。',
    steps: ['先看專案裡的一個問題', '找出原因，動手改', '整理成下次能直接用的做法'],
    instead: { text: '第一次寫程式，擔心跟不上', name: '林曉涵' }, start: 20
  },
  李柏翰: {
    id: 'li', color: '#1B3A5C', focus: '後端、資料庫、部署',
    style: '用圖解說明系統怎麼運作，每一章都有可以執行的範例。', pace: '適中', suits: '想把觀念和實作一起學會的人',
    quote: '系統看不見，所以要先畫出來。',
    about: '柏翰會先畫一張圖，說明資料從哪裡來、往哪裡去，再一段一段寫成程式。每一章結束，你手上都有能執行的東西。',
    steps: ['用一張圖看懂整個流程', '一段一段寫，每段都能執行', '故意弄壞它，練習找問題'],
    instead: { text: '比較想做看得到的畫面與互動', name: '陳建宏' }, start: 43
  },
  黃冠廷: {
    id: 'huang', color: '#2563EB', focus: '資料分析、機器學習',
    style: '用生活中的資料舉例，數學只講用得到的部分。', pace: '適中', suits: '不是理工背景也想學資料的人',
    quote: '先問對問題，再打開資料。',
    about: '冠廷用購物、追劇、天氣這些生活裡的資料當例子。每門課都會練習把結論說給不懂資料的人聽。',
    steps: ['從一個想知道答案的問題開始', '整理資料、畫圖、找線索', '用一段話把結論講清楚'],
    instead: { text: '想先把資料庫本身學好', name: '李柏翰' }, start: 52
  },
  張美怡: {
    id: 'zhang', color: '#7C3AED', focus: '介面設計、Figma',
    style: '邊畫邊說明判斷的理由，作業會示範怎麼修改。', pace: '適中', suits: '想把畫面做得更好的人',
    quote: '好看，要說得出理由。',
    about: '美怡會把設計過程攤開來講：為什麼是這個間距、為什麼換掉那個顏色。作業挑常見的問題，一步一步改給你看。',
    steps: ['看一個還不夠好的畫面', '說出哪裡怪，動手改', '比較修改前後差在哪裡'],
    instead: { text: '想先學訪談和研究，而不是畫面', name: '周雅琪' }, start: 12
  },
  周雅琪: {
    id: 'zhou', color: '#6D28D9', focus: '使用者研究、原型測試、設計系統',
    style: '用完整案例帶流程，提供可以直接使用的範本。', pace: '慢', suits: '想建立自己工作方法的人',
    quote: '先聽懂使用者，再決定要做什麼。',
    about: '雅琪用一個完整的案例走完整個流程。訪談大綱、報告和測試紀錄都附範本，下課就能拿去用。',
    steps: ['跟著案例看完整個流程', '用範本套進自己的題目', '對照檢查表，補上漏掉的'],
    instead: { text: '想馬上練 Figma、把畫面做出來', name: '張美怡' }, start: 32
  },
  許芷寧: {
    id: 'xu', color: '#BE185D', focus: '平面設計、品牌識別',
    style: '大量看作品、拆解好壞，再動手做出自己的版本。', pace: '慢', suits: '想培養眼光的人',
    quote: '眼光是看出來的，也是改出來的。',
    about: '芷寧每一章都先看作品，拆解好在哪裡，再請你做出自己的版本。重點不是背規則，而是學會判斷。',
    steps: ['看作品，說出好在哪裡', '拆解排版、字體與顏色', '做出自己的版本，再修一次'],
    instead: { text: '想做的是網頁或 App 的介面', name: '張美怡' }, start: 61
  },
  鄭宇翔: {
    id: 'zheng', color: '#B45309', focus: '產品管理、成長策略',
    style: '用情境題討論，每章都附可以填寫的文件範本。', pace: '適中', suits: '想把方法帶回團隊的人',
    quote: '決定不做什麼，和決定做什麼一樣重要。',
    about: '宇翔的課像一場討論：先給你一個兩難的情境，再一起想怎麼決定。每章都附可以填寫的文件，帶回團隊就能用。',
    steps: ['進入一個要做決定的情境', '用方法比較每個選項', '填好文件，帶回團隊討論'],
    instead: { text: '想自己動手把介面畫出來', name: '張美怡' }, start: 70
  }
}

export const getInstructor = (name) => ({ name, ...instructors[name] })
export const instructorNames = Object.keys(instructors)
export const instructorById = (id) => {
  const name = instructorNames.find((n) => instructors[n].id === id)
  return name ? getInstructor(name) : null
}

/** 搜尋用：輸入姓名的一部分，或一句話裡有完整姓名 */
export function findInstructors(keyword) {
  const kw = keyword.replace(/\s|老師|講師/g, '')
  return kw ? instructorNames.filter((n) => n.includes(kw) || kw.includes(n)) : []
}

/** 照片：去背半身照；small 是大頭照 */
export const instructorPhoto = (name, small = false) => `${import.meta.env.BASE_URL}instructors/${instructors[name].id}${small ? '-s' : ''}.webp`

/** 這位講師開的課，由基礎排到實戰；領域依課程數由多到少 */
export function instructorStats(name) {
  const list = courses.filter((c) => c.instructor === name)
  const count = {}
  for (const c of list) count[c.category] = (count[c.category] || 0) + 1
  const students = list.reduce((sum, c) => sum + c.students, 0)
  return {
    courses: list,
    byLevel: levels.map((l) => ({ ...l, courses: list.filter((c) => c.level === l.name) })).filter((l) => l.courses.length),
    domains: Object.keys(count).sort((a, b) => count[b] - count[a]),
    hours: list.reduce((sum, c) => sum + c.hours, 0),
    students,
    rating: (list.reduce((sum, c) => sum + c.rating * c.students, 0) / students).toFixed(1)
  }
}
