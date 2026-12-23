/** 各課程的圖示、代表色與示範問答，以課程 id 對應 courses.js */
import { getCourse } from './courses.js'

const HOUR = 3600000

const colorByCategory = {
  '前端開發': '#3672B5', '後端開發': '#1A5C3A', '資料科學': '#0E7490',
  'UI/UX 設計': '#7C3AED', '平面設計': '#BE185D', '產品策略': '#B45309'
}
const iconByCategory = {
  '前端開發': '⚛', '後端開發': '🖥', '資料科學': '📊', 'UI/UX 設計': '🎨', '平面設計': '🖌', '產品策略': '🚀'
}

export function getCourseLook(id) {
  const label = getCourse(id)?.categoryLabel
  return { icon: iconByCategory[label] || '📘', color: colorByCategory[label] || '#1B3A5C' }
}

/* 示範問答；hoursAgo 會換算成相對於現在的時間 */
const seedQuestions = {
  5: [
    {
      id: 's5-8',
      author: '許同學',
      hoursAgo: 192,
      helpful: 42,
      text: '為什麼 useEffect 依賴陣列留空時，某些情況還是會重複執行？',
      replies: [
        { id: 's5-81', author: '陳建宏（講師）', isInstructor: true, hoursAgo: 190, text: '這通常是因為 StrictMode 在開發環境下的雙重呼叫機制，上線後不會有此問題。' }
      ]
    },
    {
      id: 's5-9',
      author: '蔡同學',
      hoursAgo: 240,
      helpful: 38,
      text: 'Context 和 Redux 的選擇時機？什麼規模的專案才需要 Redux？',
      replies: [
        { id: 's5-91', author: '陳建宏（講師）', isInstructor: true, hoursAgo: 236, text: 'Context 適合低頻更新的全域狀態（如 theme、auth），高頻互動建議用 Zustand 或 Redux Toolkit。' }
      ]
    },
    {
      id: 's5-1',
      author: '林同學',
      hoursAgo: 2,
      text: '請問 useContext 和 Redux 的使用場景有什麼差異？什麼時候該選哪個？',
      replies: [
        {
          id: 's5-11',
          author: '陳建宏（講師）',
          isInstructor: true,
          hoursAgo: 1,
          text: '簡單來說，useContext 適合中小規模的狀態共享（如主題、語言設定），而 Redux 更適合複雜的全域狀態管理。如果你的 state 更新頻繁且需要精細控制，建議用 Redux Toolkit。'
        }
      ]
    },
    {
      id: 's5-2',
      author: '張同學',
      hoursAgo: 24,
      text: '在多層 Provider 巢狀的情況下，效能會不會有問題？',
      replies: [
        {
          id: 's5-21',
          author: '陳建宏（講師）',
          isInstructor: true,
          hoursAgo: 23,
          text: '多層 Provider 本身不會造成效能問題，關鍵在於 value 的穩定性。如果每次 render 都傳入新的 object，所有 consumer 都會重新渲染。用 useMemo 包裝 value 就能解決。'
        },
        {
          id: 's5-22',
          author: '王同學',
          hoursAgo: 20,
          text: '感謝講師！我之前遇到的效能問題就是因為這個原因。'
        }
      ]
    },
    {
      id: 's5-3',
      author: '陳同學',
      hoursAgo: 48,
      text: 'useReducer 和 useState 在效能上有差異嗎？還是只是寫法風格不同？',
      replies: [
        {
          id: 's5-31',
          author: '陳建宏（講師）',
          isInstructor: true,
          hoursAgo: 24,
          text: '效能上幾乎沒有差異，差別在於程式碼組織方式。當 state 邏輯複雜（多個相關聯的值）時，useReducer 讓邏輯更集中、更好測試。'
        }
      ]
    },
    {
      id: 's5-4',
      author: '黃同學',
      hoursAgo: 72,
      text: 'React.memo 和 useMemo 有什麼不同？我常常搞混這兩個。',
      replies: [
        {
          id: 's5-41',
          author: '陳建宏（講師）',
          isInstructor: true,
          hoursAgo: 48,
          text: 'React.memo 是高階元件（HOC），用來記憶整個元件避免不必要的重渲染；useMemo 是 Hook，用來記憶某個計算結果。一個作用於元件層級，一個作用於值層級。'
        }
      ]
    },
    {
      id: 's5-5',
      author: '李同學',
      hoursAgo: 96,
      text: 'Context 可以搭配 TypeScript 的泛型使用嗎？有沒有推薦的寫法？',
      replies: []
    },
    {
      id: 's5-6',
      author: '吳同學',
      hoursAgo: 120,
      text: '為什麼在 useEffect 裡面直接用 async function 會報警告？',
      replies: [
        {
          id: 's5-61',
          author: '陳建宏（講師）',
          isInstructor: true,
          hoursAgo: 96,
          text: '因為 useEffect 的 callback 預期回傳 cleanup function 或 undefined，但 async function 回傳的是 Promise。正確做法是在 useEffect 內部定義一個 async function 再呼叫它。'
        }
      ]
    },
    {
      id: 's5-7',
      author: '周同學',
      hoursAgo: 6,
      text: '請問 useContext 的 value 如果是 function，每次渲染都會重新建立嗎？需要用 useCallback 嗎？',
      replies: []
    }
  ]
}

const withTime = ({ hoursAgo, ...item }) => ({ ...item, createdAt: new Date(Date.now() - hoursAgo * HOUR).toISOString() })

export function getSeedQuestions(courseId) {
  return (seedQuestions[courseId] || []).map((q) => ({
    ...withTime(q), courseId: Number(courseId), replies: q.replies.map(withTime)
  }))
}
