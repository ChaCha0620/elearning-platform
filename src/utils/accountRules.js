/** 帳號的規則，前端與後端共用：前端先提醒，後端再檢查一次 */
export const NAME_MAX = 20
export const EMAIL_MAX = 254
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export const normalizeEmail = (email) => String(email ?? '').normalize('NFKC').trim().toLowerCase()

/* 外流密碼裡最常見、而且夠 8 個字的那些 */
const COMMON = new Set(`12345678 123456789 1234567890 12345678910 123123123 123321123 147258369 987654321 9876543210 0123456789 1q2w3e4r 1q2w3e4r5t 1qaz2wsx 1qaz2wsx3edc
  qwertyuiop qwerty123 qwerty12 qwer1234 asdfghjkl asdf1234 zxcvbnm1 zaq12wsx password password1 password12 password123 passw0rd p@ssw0rd p@ssword admin123 admin1234 abcd1234
  abc12345 abc123456 abcdefgh a1234567 a12345678 a123456789 aa123456 aaa111222 iloveyou iloveyou1 welcome1 letmein1 football baseball superman batman123 sunshine princess
  dragon123 monkey123 michael1 trustno1 changeme computer internet whatever starwars 520131400 5201314520 woaini1314 woaini520 qq123456 taiwan123`.split(/\s+/))

export function nameProblem(name) {
  const value = String(name ?? '').trim()
  return !value ? '請輸入暱稱' : value.length > NAME_MAX ? `暱稱最多 ${NAME_MAX} 個字` : ''
}

export function emailProblem(email) {
  const value = normalizeEmail(email)
  return !value ? '請輸入 Email' : value.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Email 格式不正確'
}

export function passwordProblem(password, email = '') {
  const value = String(password ?? '')
  if (value.length < PASSWORD_MIN) return `密碼至少需要 ${PASSWORD_MIN} 個字元`
  if (value.length > PASSWORD_MAX) return `密碼最多 ${PASSWORD_MAX} 個字元`
  const plain = value.normalize('NFKC').toLowerCase()
  const mail = normalizeEmail(email)
  const guessable = COMMON.has(plain) || /^(.)\1+$/.test(plain) || (mail && [mail, mail.split('@')[0]].includes(plain))
  return guessable ? '這個密碼太容易被猜到，請換一個' : ''
}
