/**
 * 常見的每週空閒時段；when 是顯示的文字，ranges 為 [星期 0–6, 起, 迄]。
 * span 是每次上多久（小時），有寫的才會一起改
 */
export const timePresets = [
  { icon: 'coffee-duotone', label: '每天一點點', when: ['每天 21:00', '30 分鐘'], span: 0.5, ranges: [0, 1, 2, 3, 4, 5, 6].map((d) => [d, 21, 22]) },
  { icon: 'moon-stars-duotone', label: '工作日晚上', when: ['週一到五', '19:00–22:00'], ranges: [0, 1, 2, 3, 4].map((d) => [d, 19, 22]) },
  { icon: 'lightning-duotone', label: '週末充電', when: ['六、日', '10:00–18:00'], ranges: [[5, 10, 18], [6, 10, 18]] },
  { icon: 'sun-horizon-duotone', label: '每天早晨', when: ['每天', '07:00–09:00'], ranges: [0, 1, 2, 3, 4, 5, 6].map((d) => [d, 7, 9]) },
  { icon: 'shuffle-duotone', label: '斜槓族模式', when: ['三、五晚上', '週末下午'], ranges: [[2, 19, 22], [4, 19, 22], [5, 14, 18], [6, 14, 18]] },
  { icon: 'moon-duotone', label: '夜貓子', when: ['每晚', '23:00–01:00'], ranges: [0, 1, 2, 3, 4, 5, 6].flatMap((d) => [[d, 23, 24], [d, 0, 1]]) }
]

/** 每次上多久：一章約 15–30 分鐘 */
export const sessionLengths = [
  { value: 0.5, label: '30 分鐘', note: '剛好一章' },
  { value: 1, label: '1 小時', note: '2～3 章' }
]
