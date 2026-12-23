/**
 * 各課程的示範筆記、問答與附件，以課程 id 對應 courses.js。
 * 沒有列出的課程就顯示空狀態，不會借用別門課的內容。
 */
const extras = {
  5: {
    icon: '⚛',
    color: '#3672B5',
    notes: [
      {
        time: '03:45',
        color: 'bg-[#1B3A5C]',
        text: 'useEffect 的依賴寫法要避免 object reference 陷阱',
        chapter: '章節 2-2 · useContext 深度整合'
      },
      {
        time: '11:20',
        color: 'bg-[#5B3FA8]',
        text: 'Context 穿透多層元件時需注意重渲染效能問題',
        chapter: '章節 2-1 · Context 的設計哲學'
      },
      {
        time: '05:32',
        color: 'bg-[#1B3A5C]',
        text: 'React 渲染機制：Virtual DOM diff 演算法',
        chapter: '章節 1-1 · React 渲染機制回顧'
      },
      {
        time: '14:10',
        color: 'bg-[#1B3A5C]',
        text: 'useCallback 和 useMemo 的使用時機差異',
        chapter: '章節 1-2 · Hooks 使用規則'
      },
      {
        time: '08:55',
        color: 'bg-[#5B3FA8]',
        text: 'Provider 巢狀層級過深會造成不必要的重渲染',
        chapter: '章節 2-1 · Context 的設計哲學'
      },
      {
        time: '22:15',
        color: 'bg-[#1B3A5C]',
        text: 'useReducer 適合處理複雜的狀態邏輯，可替代多個 useState',
        chapter: '章節 1-2 · Hooks 使用規則'
      },
      {
        time: '17:30',
        color: 'bg-[#5B3FA8]',
        text: 'createContext 的 defaultValue 只在沒有 Provider 包裹時生效',
        chapter: '章節 2-1 · Context 的設計哲學'
      },
      {
        time: '06:48',
        color: 'bg-[#1B3A5C]',
        text: 'StrictMode 會在開發環境下雙重呼叫 useEffect，上線後不會',
        chapter: '章節 1-1 · React 渲染機制回顧'
      }
    ],
    questions: [
      {
        question: '為什麼 useEffect 依賴陣列留空時，某些情況還是會重複執行？',
        answer: '這通常是因為 StrictMode 在開發環境下的雙重呼叫機制，上線後不會有此問題。',
        helpfulCount: 42,
        instructorReplied: true
      },
      {
        question: 'Context 和 Redux 的選擇時機？什麼規模的專案才需要 Redux？',
        answer: 'Context 適合低頻更新的全域狀態（如 theme、auth），高頻互動建議用 Zustand 或 Redux Toolkit。',
        helpfulCount: 38,
        instructorReplied: true
      }
    ],
    qaItems: [
      {
        id: 1,
        author: '林同學',
        avatar: '林',
        time: '2 小時前',
        sortOrder: 6,
        question: '請問 useContext 和 Redux 的使用場景有什麼差異？什麼時候該選哪個？',
        replies: [
          {
            id: 11,
            author: '陳建宏（講師）',
            avatar: '陳',
            isInstructor: true,
            time: '1 小時前',
            text: '簡單來說，useContext 適合中小規模的狀態共享（如主題、語言設定），而 Redux 更適合複雜的全域狀態管理。如果你的 state 更新頻繁且需要精細控制，建議用 Redux Toolkit。'
          }
        ]
      },
      {
        id: 2,
        author: '張同學',
        avatar: '張',
        time: '1 天前',
        sortOrder: 5,
        question: '在多層 Provider 巢狀的情況下，效能會不會有問題？',
        replies: [
          {
            id: 21,
            author: '陳建宏（講師）',
            avatar: '陳',
            isInstructor: true,
            time: '23 小時前',
            text: '多層 Provider 本身不會造成效能問題，關鍵在於 value 的穩定性。如果每次 render 都傳入新的 object，所有 consumer 都會重新渲染。用 useMemo 包裝 value 就能解決。'
          },
          {
            id: 22,
            author: '王同學',
            avatar: '王',
            time: '20 小時前',
            text: '感謝講師！我之前遇到的效能問題就是因為這個原因。'
          }
        ]
      },
      {
        id: 3,
        author: '陳同學',
        avatar: '陳',
        time: '2 天前',
        sortOrder: 4,
        question: 'useReducer 和 useState 在效能上有差異嗎？還是只是寫法風格不同？',
        replies: [
          {
            id: 31,
            author: '陳建宏（講師）',
            avatar: '陳',
            isInstructor: true,
            time: '1 天前',
            text: '效能上幾乎沒有差異，差別在於程式碼組織方式。當 state 邏輯複雜（多個相關聯的值）時，useReducer 讓邏輯更集中、更好測試。'
          }
        ]
      },
      {
        id: 4,
        author: '黃同學',
        avatar: '黃',
        time: '3 天前',
        sortOrder: 3,
        question: 'React.memo 和 useMemo 有什麼不同？我常常搞混這兩個。',
        replies: [
          {
            id: 41,
            author: '陳建宏（講師）',
            avatar: '陳',
            isInstructor: true,
            time: '2 天前',
            text: 'React.memo 是高階元件（HOC），用來記憶整個元件避免不必要的重渲染；useMemo 是 Hook，用來記憶某個計算結果。一個作用於元件層級，一個作用於值層級。'
          }
        ]
      },
      {
        id: 5,
        author: '李同學',
        avatar: '李',
        time: '4 天前',
        sortOrder: 2,
        question: 'Context 可以搭配 TypeScript 的泛型使用嗎？有沒有推薦的寫法？',
        replies: []
      },
      {
        id: 6,
        author: '吳同學',
        avatar: '吳',
        time: '5 天前',
        sortOrder: 1,
        question: '為什麼在 useEffect 裡面直接用 async function 會報警告？',
        replies: [
          {
            id: 61,
            author: '陳建宏（講師）',
            avatar: '陳',
            isInstructor: true,
            time: '4 天前',
            text: '因為 useEffect 的 callback 預期回傳 cleanup function 或 undefined，但 async function 回傳的是 Promise。正確做法是在 useEffect 內部定義一個 async function 再呼叫它。'
          }
        ]
      },
      {
        id: 7,
        author: '周同學',
        avatar: '周',
        time: '6 小時前',
        sortOrder: 7,
        question: '請問 useContext 的 value 如果是 function，每次渲染都會重新建立嗎？需要用 useCallback 嗎？',
        replies: []
      }
    ],
    attachments: [
      {
        id: 1,
        name: 'useContext 範例程式碼.zip',
        size: '24 KB',
        type: 'zip'
      },
      {
        id: 2,
        name: 'Context API 筆記講義.pdf',
        size: '1.2 MB',
        type: 'pdf'
      },
      {
        id: 3,
        name: '狀態管理比較表.png',
        size: '340 KB',
        type: 'image'
      }
    ]
  },
  11: {
    icon: '🎨',
    color: '#E67E22',
    notes: [
        { time: '02:18', color: 'bg-[#E67E22]', text: '設計系統的一致性原則：色彩、間距、字級要統一', chapter: '章節 1-1 · 設計系統基礎' },
        { time: '07:30', color: 'bg-[#E67E22]', text: '可用性測試應在原型階段就開始進行', chapter: '章節 1-3 · 可用性測試入門' },
        { time: '15:42', color: 'bg-[#E67E22]', text: '情緒板（Mood Board）有助於統一視覺方向', chapter: '章節 2-1 · 視覺設計流程' }
      ]
  },
  2: {
    icon: '📜',
    color: '#1A5C3A',
    notes: [
        { time: '06:10', color: 'bg-[#1A5C3A]', text: '閉包（Closure）保留外層函式的作用域鏈', chapter: '章節 3-1 · 閉包與作用域' },
        { time: '09:45', color: 'bg-[#1A5C3A]', text: 'Promise.all 會在任一失敗時直接 reject，注意錯誤處理', chapter: '章節 4-2 · 非同步程式設計' }
      ]
  }
}

const empty = { icon: '📘', color: '#1B3A5C', notes: [], questions: [], qaItems: [], attachments: [] }

export function getCourseExtras(id) {
  return { ...empty, ...extras[id] }
}

export const courseIdsWithNotes = [5, 11, 2]
