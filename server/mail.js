import nodemailer from 'nodemailer'

const escape = (text) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

/* 信裡不放暱稱：誰都能用別人的 Email 註冊，暱稱填成廣告或網址，就會由我們寄出去 */
function resetMail({ to, link, minutes }) {
  return {
    to, subject: '重設你的學易點密碼',
    text: `你好：\n\n點下面的連結設定新密碼，${minutes} 分鐘內有效，只能用一次。\n${link}\n\n如果不是你申請的，不用理會這封信，密碼不會改變。\n\n學易點`,
    html: `<div style="max-width:480px;margin:0 auto;padding:24px;font-family:-apple-system,'PingFang TC','Microsoft JhengHei',sans-serif;font-size:16px;line-height:1.7;color:#10233d">
<p>你好：</p>
<p>點下面的按鈕設定新密碼，${minutes} 分鐘內有效，只能用一次。</p>
<p style="margin:28px 0"><a href="${escape(link)}" style="display:inline-block;padding:13px 28px;border-radius:99px;background:#3672b5;color:#fff;font-weight:700;text-decoration:none">設定新密碼</a></p>
<p style="font-size:14px;color:#5b6a82">按鈕打不開時，把這個網址貼到瀏覽器：<br>${escape(link)}</p>
<p style="font-size:14px;color:#5b6a82">如果不是你申請的，不用理會這封信，密碼不會改變。</p>
<p style="font-size:14px;color:#5b6a82">學易點</p></div>`
  }
}

/** 用 SMTP 寄信，例如 Gmail 的應用程式密碼；連線一定要加密，密碼才不會被看到 */
export function createMailer({ host, port, user, pass, from }) {
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: true, auth: { user, pass }, connectionTimeout: 10_000 })
  return { sendReset: (info) => transport.sendMail({ from, ...resetMail(info) }) }
}

/** 開發時不寄信，直接把連結印在終端機 */
export const consoleMailer = (print = console.log) => ({ sendReset: async ({ to, link }) => { print(`\n[重設密碼] ${to}\n${link}\n`) } })
