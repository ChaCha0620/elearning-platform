/**
 * 這一版網站開了哪些功能，建置時由環境變數決定（server/features.js）：
 *   accounts  真正的帳號與資料庫；沒開時，帳號與紀錄只存在這個瀏覽器（GitHub Pages 版）
 *   mail      可以寄重設密碼的信
 *   ai        由 AI 寫說明與建議
 */
/* global __FEATURES__ */
export const features = __FEATURES__
