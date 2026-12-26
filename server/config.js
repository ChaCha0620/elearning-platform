import { featuresOf } from './features.js'

const number = (value, fallback) => (Number(value) > 0 ? Number(value) : fallback)

/* 信裡的連結一定要指向自己的網站，不能相信請求帶來的 Host */
function siteUrl(env) {
  const vercel = env.VERCEL_ENV === 'production' ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_URL
  return (env.SITE_URL || (vercel ? `https://${vercel}` : '')).replace(/\/+$/, '')
}

/** 後端設定，全部來自環境變數；每一項的說明在 docs/系統架構.md */
export function readConfig(env = process.env) {
  const features = featuresOf(env)
  return {
    features,
    databaseUrl: env.DATABASE_URL || '',
    siteUrl: siteUrl(env),
    /* 只有 Vercel 會覆寫這些標頭，其他地方誰都能偽造 */
    trustProxy: Boolean(env.VERCEL),
    mail: features.mail && {
      host: env.SMTP_HOST || 'smtp.gmail.com', port: number(env.SMTP_PORT, 465),
      user: env.SMTP_USER, pass: env.SMTP_PASS, from: env.MAIL_FROM || `學易點 <${env.SMTP_USER}>`
    },
    ai: features.ai && {
      apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined,
      model: env.AI_MODEL || 'claude-opus-5-6',
      /* 全站一天最多呼叫幾次，費用才有上限；寫過的內容會存起來，不會再算一次 */
      dailyLimit: number(env.AI_DAILY_LIMIT, 50)
    }
  }
}
