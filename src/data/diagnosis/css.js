/** 「css」關鍵字的能力檢測題 */
export const cssQuestions = [
  {
    question: '在 CSS 盒模型（Box Model）中，box-sizing: border-box 的效果是？',
    options: [
      { label: 'width 和 height 只包含 content', value: 'a' },
      { label: 'width 和 height 包含 content + padding + border', value: 'b' },
      { label: 'width 和 height 包含 margin', value: 'c' },
      { label: '讓元素變成 inline 元素', value: 'd' }
    ],
    answer: 'b',
    explanation: 'border-box 讓 width/height 包含 padding 和 border，更符合直覺的計算方式。'
  },
  {
    question: '使用 Flexbox 時，若要讓子元素在主軸上均勻分佈且兩端貼邊，應使用哪個屬性值？',
    options: [
      { label: 'justify-content: center', value: 'a' },
      { label: 'justify-content: space-between', value: 'b' },
      { label: 'align-items: stretch', value: 'c' },
      { label: 'flex-wrap: wrap', value: 'd' }
    ],
    answer: 'b',
    explanation: 'space-between 會讓第一個元素靠左、最後一個靠右，中間均勻分佈。'
  },
  {
    question: '下列哪個 CSS 選擇器的優先級（Specificity）最高？',
    options: [
      { label: '.card .title', value: 'a' },
      { label: '#main .title', value: 'b' },
      { label: 'div.card > h2', value: 'c' },
      { label: 'body .card .title', value: 'd' }
    ],
    answer: 'b',
    explanation: '#main 是 ID 選擇器（權重 100），遠高於 class 選擇器（權重 10）。'
  },
  {
    question: '要讓一個元素在不同螢幕寬度下顯示不同樣式，應該使用下列哪個技術？',
    options: [
      { label: 'CSS Variables', value: 'a' },
      { label: '@media query', value: 'b' },
      { label: '@keyframes', value: 'c' },
      { label: 'calc() 函式', value: 'd' }
    ],
    answer: 'b',
    explanation: '@media query 可根據視窗寬度等條件套用不同樣式，是 RWD 的核心技術。'
  },
  {
    question: '下列關於 CSS Grid 的敘述，哪一個是正確的？',
    options: [
      { label: 'Grid 只能做一維佈局', value: 'a' },
      { label: 'grid-template-columns 定義的是列高', value: 'b' },
      { label: 'Grid 支援二維（行與列）佈局', value: 'c' },
      { label: 'Grid 不支援 gap 屬性', value: 'd' }
    ],
    answer: 'c',
    explanation: 'CSS Grid 是二維佈局系統，可以同時控制行（row）和列（column）。'
  },
  {
    question: '以下哪個方法可以讓 position: absolute 的元素在父容器中垂直水平置中？',
    options: [
      { label: 'margin: auto 搭配 top/right/bottom/left: 0', value: 'a' },
      { label: 'text-align: center', value: 'b' },
      { label: 'float: center', value: 'c' },
      { label: 'vertical-align: middle', value: 'd' }
    ],
    answer: 'a',
    explanation: '搭配 inset: 0 + margin: auto，可讓絕對定位的元素完美置中。'
  },
  {
    question: '下列哪個屬性可以為元素的狀態變化添加平滑動畫效果？',
    options: [
      { label: 'animation-name', value: 'a' },
      { label: 'transition', value: 'b' },
      { label: 'transform', value: 'c' },
      { label: 'will-change', value: 'd' }
    ],
    answer: 'b',
    explanation: 'transition 用於在屬性值變化時添加過渡動畫，例如 hover 狀態的顏色變化。'
  },
  {
    question: '在 CSS 中，z-index 只在下列哪種情況下才會生效？',
    options: [
      { label: '元素使用了 display: block', value: 'a' },
      { label: '元素設定了 position 為 relative/absolute/fixed/sticky', value: 'b' },
      { label: '元素有設定 overflow: hidden', value: 'c' },
      { label: '元素是 flexbox 的子元素（永遠生效）', value: 'd' }
    ],
    answer: 'b',
    explanation: 'z-index 只對建立了「層疊上下文」的定位元素生效。'
  }
]
