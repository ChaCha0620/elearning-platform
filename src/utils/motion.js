/** 使用者在系統選了「減少動態效果」：移動、數字跳動一律直接到結果 */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** 捲動到指定位置的方式：關閉動畫的人直接跳過去 */
export const scrollWay = () => (calm() ? 'auto' : 'smooth')
