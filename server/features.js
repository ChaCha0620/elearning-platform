/**
 * 依環境變數決定開哪些功能。vite.config.js 建置時也用它，畫面和後端才會一致；
 * GitHub Pages 建置時什麼都沒設定，就是只用瀏覽器存資料的版本。
 */
export function featuresOf(env) {
  const accounts = Boolean(env.DATABASE_URL)
  return {
    accounts,
    /* 信裡的連結要指向自己的網站：Vercel 會提供網址，其他地方要設定 SITE_URL */
    mail: accounts && Boolean(env.SMTP_USER && env.SMTP_PASS && (env.SITE_URL || env.VERCEL)),
    /* 次數上限與快取都記在資料庫，所以有資料庫才開 */
    ai: accounts && Boolean(env.ANTHROPIC_API_KEY)
  }
}
