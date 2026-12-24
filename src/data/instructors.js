/** 講師（示範資料）：選課時最需要知道的是擅長什麼、怎麼教、適合誰，不列無法查證的經歷 */
export const instructors = {
  林曉涵: {
    color: '#4A7C59', focus: '網頁切版、設計入門',
    style: '每一步都先示範再練習，專有名詞第一次出現一定解釋。', pace: '慢', suits: '第一次學、怕跟不上的人'
  },
  陳建宏: {
    color: '#3672B5', focus: 'JavaScript、React',
    style: '先講為什麼，再用小專案驗證；常比較不同寫法的取捨。', pace: '適中', suits: '想搞懂原理的人'
  },
  王俊傑: {
    color: '#0E7490', focus: 'TypeScript、Vue、前端工程',
    style: '直接從真實專案的問題切入，節奏較快。', pace: '快', suits: '已經有基礎、想馬上用在工作的人'
  },
  李柏翰: {
    color: '#1B3A5C', focus: '後端、資料庫、部署',
    style: '用圖解說明系統怎麼運作，每一章都有可以執行的範例。', pace: '適中', suits: '想把觀念和實作一起學會的人'
  },
  黃冠廷: {
    color: '#2563EB', focus: '資料分析、機器學習',
    style: '用生活中的資料舉例，數學只講用得到的部分。', pace: '適中', suits: '不是理工背景也想學資料的人'
  },
  張美怡: {
    color: '#7C3AED', focus: '介面設計、Figma',
    style: '邊畫邊說明判斷的理由，作業會示範怎麼修改。', pace: '適中', suits: '想把畫面做得更好的人'
  },
  周雅琪: {
    color: '#6D28D9', focus: '使用者研究、原型測試、設計系統',
    style: '用完整案例帶流程，提供可以直接使用的範本。', pace: '慢', suits: '想建立自己工作方法的人'
  },
  許芷寧: {
    color: '#BE185D', focus: '平面設計、品牌識別',
    style: '大量看作品、拆解好壞，再動手做出自己的版本。', pace: '慢', suits: '想培養眼光的人'
  },
  鄭宇翔: {
    color: '#B45309', focus: '產品管理、成長策略',
    style: '用情境題討論，每章都附可以填寫的文件範本。', pace: '適中', suits: '想把方法帶回團隊的人'
  }
}

export const getInstructor = (name) => ({ name, ...instructors[name] })
