/** 常見的每週空閒時段；days 為 [星期 0–6, 起, 迄] */
export const timePresets = [
  { key: 'evening', label: '平日晚上', note: '週一到五 19:00–22:00', icon: 'fa-solid fa-moon', ranges: [0, 1, 2, 3, 4].map((d) => [d, 19, 22]) },
  { key: 'weekend', label: '週末白天', note: '週六、日 10:00–18:00', icon: 'fa-solid fa-sun', ranges: [[5, 10, 18], [6, 10, 18]] },
  { key: 'morning', label: '每天早起', note: '每天 07:00–09:00', icon: 'fa-solid fa-mug-hot', ranges: [0, 1, 2, 3, 4, 5, 6].map((d) => [d, 7, 9]) },
  { key: 'mixed', label: '零散時間', note: '週三、五晚上＋週末下午', icon: 'fa-solid fa-shuffle', ranges: [[2, 19, 22], [4, 19, 22], [5, 14, 18], [6, 14, 18]] }
]
