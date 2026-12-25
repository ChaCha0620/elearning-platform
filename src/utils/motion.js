/** 使用者在系統選了「減少動態效果」：移動、數字跳動一律直接到結果 */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
