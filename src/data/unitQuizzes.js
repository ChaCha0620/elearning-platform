import { getCurriculum } from './curriculum.js'
import { passScore, reviewOf, toStep } from '../utils/quizOptions.js'

/**
 * 單元測驗題庫：複習性質的單元用它確認基礎還在（名稱與題數寫在 curriculum.js 的 quiz）。
 * key 是「課程-單元」；每題 [題目, [正解, 其他三個選項], 解析, 對應單元裡的第幾章]
 */
export const unitQuizBank = {
  '5-1': [
    ['呼叫 setState 之後，React 會怎麼更新畫面？', ['重新執行元件，只更新有變的部分', '清空整個頁面，再從頭重新畫一次', '直接改掉頁面上綁定的那個標籤', '等使用者重新整理之後才會更新'], 'React 會比較前後兩次的結果，只把有差異的地方套用到 DOM。', 1],
    ['下面哪一個位置可以呼叫 useState？', ['元件函式的最上層', 'if 條件判斷的區塊裡', 'for 迴圈的區塊裡', '按鈕的 onClick 函式裡'], 'Hooks 靠呼叫的順序辨認彼此，放在條件或迴圈裡，順序就可能改變。', 2],
    ['購物車數量要同時顯示在頁首和商品頁，狀態放在哪裡最合適？', ['兩者共同的上層元件', '頁首元件自己的 state', '商品頁元件自己的 state', '兩個元件各存一份 state'], '把狀態提升到共同的上層，再用 props 往下傳，兩邊才會一致。', 3],
    ['useEffect(fn, [userId]) 裡的 fn，會在什麼時候執行？', ['第一次渲染後，和 userId 改變後', '每次渲染後，不管 userId 有沒有變', '只在第一次渲染之後執行一次', '只在元件離開畫面的時候執行'], '第二個參數給空陣列才是只執行一次；完全不寫，則每次渲染後都會執行。', 4],
    ['兩個元件都用了同一個自訂 Hook useCounter()，它們的數字會怎樣？', ['各自獨立，互不影響', '共用同一個數字，一起變動', '後面的會覆蓋前面的', '第二個元件會拋出錯誤'], '自訂 Hook 共用的是邏輯，不是狀態；要共用資料，就需要接下來要學的 Context 或狀態管理工具。', 5]
  ]
}

/** 給 QuizDialog 用的一份單元測驗；重測（attempt 不同）時選項會換位置 */
export function getUnitQuiz(courseId, unitIndex, attempt = 0) {
  const key = `${courseId}-${unitIndex}`
  const bank = unitQuizBank[key]
  if (!bank) return null
  const unit = getCurriculum(courseId)[unitIndex - 1]
  const steps = bank.map((q, i) => ({ ...toStep(q, `${key}-${i}`, `${key}-${i}-${attempt}`), isTest: true, no: i + 1, of: `共 ${bank.length} 題` }))
  return {
    key: `unit-${key}-${attempt}`,
    type: 'unit',
    icon: 'clipboard-text-duotone',
    title: `單元測驗：${unit.quiz.title}`,
    subtitle: `單元 ${unit.index}・${unit.title}`,
    loading: ['正在批改你的答案…', '找出還不熟的章節…'],
    steps: () => steps,
    diagnose(answers) {
      const details = steps.map((s) => reviewOf(s, answers[s.id]))
      const correct = details.filter((d) => d.isCorrect).length
      return {
        correct, total: details.length, passed: correct >= passScore(details.length), details,
        /** 答錯的題目對應到哪幾章（整門課的流水號） */
        weakLessons: [...new Set(bank.filter((_, i) => !details[i].isCorrect).map((q) => unit.lessons[q[3] - 1].no))]
      }
    }
  }
}
