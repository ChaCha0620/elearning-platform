/**
 * 章節講義，key 是「課程 id-章節流水號」。目前寫完的是課程 5（完整示範課程）。
 * 每份：points 重點、code 範例（可省略）、practice 練習
 */
const reactState = [
  { points: ['狀態或父層改變時，元件函式會重新執行，這叫渲染；渲染不等於更新 DOM。', 'React 比較前後兩次的結果，只把差異寫進 DOM。', '父元件渲染時，子元件預設也會跟著渲染。'], practice: '在父、子元件各放一個 console.log，觀察按下按鈕時誰會執行。' },
  { points: ['只在元件或自訂 Hook 的最上層呼叫 Hook，不能放進 if 或迴圈。', 'React 靠呼叫順序對應每個 Hook 的狀態，順序變了就會錯位。', '依賴陣列要列出 effect 用到的所有會變的值。'], code: "// 錯誤：順序可能改變\nif (open) useEffect(() => {})\n\n// 正確：條件寫在裡面\nuseEffect(() => {\n  if (!open) return\n  // ...\n}, [open])", practice: '開啟 eslint-plugin-react-hooks，修正專案中的一個警告。' },
  { points: ['Props 由父層傳入、唯讀；State 由元件自己管理。', '能從現有資料算出來的，就不要再存成 State。', '兩個元件要共用同一份資料時，把 State 提升到最近的共同父層。'], code: 'function Cart({ items }) {\n  const [coupon, setCoupon] = useState(null)\n  // 總價可以算出來，不需要 useState\n  const total = items.reduce((s, i) => s + i.price, 0)\n}', practice: '找出一個可以刪掉的 useState，改成直接計算。' },
  { points: ['掛載、更新、卸載三個階段，都可以用 useEffect 表達。', '清理函式會在下次 effect 前與卸載時執行。', '開發模式的 StrictMode 會多跑一次，用來找出缺少的清理。'], code: 'useEffect(() => {\n  const id = setInterval(tick, 1000)\n  return () => clearInterval(id)\n}, [])', practice: '寫一個倒數計時元件，確認離開頁面後計時器有停止。' },
  { points: ['自訂 Hook 是以 use 開頭、可以呼叫其他 Hook 的函式。', '共用的是邏輯，不是狀態；每次呼叫都有各自的狀態。', '一個 Hook 只負責一件事，命名說明它提供什麼。'], code: "function useLocalStorage(key, initial) {\n  const [value, setValue] = useState(() =>\n    JSON.parse(localStorage.getItem(key)) ?? initial)\n  useEffect(() => {\n    localStorage.setItem(key, JSON.stringify(value))\n  }, [key, value])\n  return [value, setValue]\n}", practice: '把一段重複出現的 effect 抽成自訂 Hook。' },
  { points: ['Context 解決的是「一層一層傳 props」的麻煩。', '它是傳遞機制，本身不管理狀態。', '適合主題、語言、登入者這類範圍廣、變動少的資料。'], practice: '列出專案中被傳超過三層的 props，判斷哪些適合 Context。' },
  { points: ['createContext 建立、Provider 提供、useContext 讀取。', '預設值只有在外層沒有 Provider 時才會使用。', '包成 useTheme 這類自訂 Hook，可以集中檢查與報錯。'], code: "const ThemeContext = createContext(null)\n\nexport function useTheme() {\n  const ctx = useContext(ThemeContext)\n  if (!ctx) throw new Error('useTheme 必須放在 ThemeProvider 裡')\n  return ctx\n}", practice: '為登入者資料建立 Provider 與 useUser。' },
  { points: ['value 的參考改變，所有讀取它的元件都會重新渲染。', '把常變的值與不常變的函式拆成兩個 Context。', '用 useMemo 固定物件，避免無謂的更新。'], code: 'const value = useMemo(() => ({ user, logout }), [user, logout])\nreturn <UserContext.Provider value={value}>{children}</UserContext.Provider>', practice: '用 React DevTools 的 Profiler 比較拆分前後的渲染次數。' },
  { points: ['memo 讓元件在 props 沒變時略過渲染；useMemo 記住計算結果。', 'useCallback 記住函式參考，通常搭配 memo 才有意義。', '先量測再優化，記憶本身也有成本。'], practice: '找一個渲染較慢的清單，量測加上 memo 前後的時間。' },
  { points: ['依功能拆分 Provider，放在需要它的最小範圍。', '多層 Provider 可以組成一個 AppProviders 元件。', '更新頻繁、使用者眾多時，應考慮專門的狀態函式庫。'], practice: '作業：把購物車的狀態改寫成 CartProvider 與 useCart。' },
  { points: ['Redux Toolkit 是官方建議的寫法，省去大量樣板。', '資料流是單向的：派發 action → reducer 產生新狀態 → 畫面更新。', 'configureStore 已內建常用中介層與 DevTools。'], code: "export const store = configureStore({\n  reducer: { cart: cartReducer }\n})", practice: '建立一個只有計數器的 store，觀察 DevTools 的紀錄。' },
  { points: ['依功能切分 slice，不是依頁面。', '狀態保持最小，衍生資料交給 selector。', '有 id 的清單，用 createEntityAdapter 正規化會更好查找。'], practice: '為待辦清單設計狀態形狀，先寫在紙上再寫程式。' },
  { points: ['createSlice 一次產生 reducer 與 action。', '看似直接修改 state，其實 Immer 會產生新物件。', 'createAsyncThunk 會派發 pending、fulfilled、rejected 三種狀態。'], code: "const cartSlice = createSlice({\n  name: 'cart',\n  initialState: { items: [] },\n  reducers: {\n    added(state, action) {\n      state.items.push(action.payload)\n    }\n  }\n})", practice: '為讀取商品清單加上載入中與失敗的畫面。' },
  { points: ['selector 集中讀取邏輯，元件不必知道狀態形狀。', 'createSelector 會在輸入沒變時回傳同一個結果。', '每次都回傳新陣列的 selector 會造成多餘的渲染。'], code: 'const selectTotal = createSelector(\n  [(s) => s.cart.items],\n  (items) => items.reduce((sum, i) => sum + i.price, 0)\n)', practice: '把元件中的 filter 移到 createSelector。' },
  { points: ['伺服器資料需要快取、重新抓取與失效，RTK Query 都已處理。', 'providesTags 與 invalidatesTags 描述哪些資料要重抓。', '同一個查詢在多個元件使用，只會發出一次請求。'], practice: '把一個 createAsyncThunk 改寫成 RTK Query 端點。' },
  { points: ['可以逐筆檢視 action 與前後狀態的差異。', '時間旅行讓你回到任一個時間點。', '匯出狀態檔，方便重現別人遇到的問題。'], practice: '作業：用 Redux Toolkit 重構 todo app，並附上 DevTools 截圖。' },
  { points: ['一個 create 就能建立 store，不需要 Provider。', '用 selector 取值，元件只在該值改變時更新。', '適合想要輕量、又不想受 Context 效能限制的專案。'], code: 'const useCart = create((set) => ({\n  items: [],\n  add: (item) => set((s) => ({ items: [...s.items, item] }))\n}))', practice: '用 Zustand 重寫前面的購物車，比較程式碼行數。' },
  { points: ['每個 slice 是一個回傳物件的函式，最後合併。', 'slice 之間可以用 get() 讀取彼此的狀態。', '動作與狀態放在一起，搬移功能時比較容易。'], practice: '把使用者與購物車拆成兩個 slice。' },
  { points: ['persist 把狀態存進 localStorage，可用 partialize 只存部分欄位。', '資料格式改變時，要提高 version 並寫 migrate。', 'devtools 讓 Zustand 也能使用 Redux DevTools。'], practice: '為購物車加上 persist，重新整理後確認資料還在。' },
  { points: ['巢狀物件手動展開很容易漏掉一層。', 'Immer 讓你以修改草稿的方式寫更新。', '狀態如果常需要深層更新，也可以考慮攤平結構。'], practice: '把一段三層展開運算子的更新改用 Immer。' },
  { points: ['Context 傳遞的是值，Zustand 管理的是狀態。', '低頻、小範圍用 Context；高頻或跨頁面用 Zustand。', '兩者可以並存，不需要全部統一。'], practice: '為專案中的每個全域狀態寫下選擇理由。' },
  { points: ['一次搬一個 slice，讓新舊並存一段時間。', '先補測試，再替換實作。', '元件只透過自訂 Hook 取用狀態，遷移時就不必改元件。'], practice: '挑一個最小的 slice 試著遷移，記錄遇到的問題。' },
  { points: ['伺服器狀態的來源在遠端，本地只是快取。', '客戶端狀態只存在瀏覽器，例如側欄是否展開。', '混在一起管理，是許多同步錯誤的來源。'], practice: '把專案所有狀態分成這兩類。' },
  { points: ['依功能分資料夾，相關的元件、Hook、測試放在一起。', '功能之間只透過公開的 index 匯出互動。', '共用資料夾只放真正被多處使用的東西。'], practice: '把一個依類型分類的資料夾改成依功能分類。' },
  { points: ['元件庫不該知道業務規則。', '領域邏輯寫成純函式，不依賴 React，也最容易測試。', '頁面負責把資料與元件組起來。'], practice: '從元件中抽出一段計算邏輯，改寫成純函式並測試。' },
  { points: ['錯誤邊界攔截渲染時的錯誤，避免整頁空白。', '事件處理器與非同步錯誤不會被它攔截。', 'Suspense 統一處理載入中的畫面，擺放位置決定影響範圍。'], practice: '為側欄與主內容各放一個錯誤邊界，模擬其中一邊失敗。' },
  { points: ['優先測試 reducer 與 selector 這類純函式。', '元件測試以使用者看得到的結果為準，不測內部狀態。', '每個測試建立新的 store，避免互相影響。'], practice: '為購物車寫三個測試：加入、移除、計算總價。' },
  { points: ['先問：這份資料從哪裡來？誰要用？多久變一次？', '能放在元件內就放元件內，需要時再提升。', '把選擇與理由寫下來，團隊才能一致。'], practice: '完成你的架構決策清單，並用它檢查一個現有專案。' }
]

const handouts = Object.fromEntries(reactState.map((h, i) => [`5-${i + 1}`, h]))

export const getHandout = (courseId, no) => handouts[`${courseId}-${no}`] || null
