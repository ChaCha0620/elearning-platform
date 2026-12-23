import { defineStore } from 'pinia'
import { hashPassword, verifyPassword } from '../utils/password.js'

/* 帳號只存在這個瀏覽器；接後端後，register / login 改成呼叫 API 即可 */
export const GUEST_ID = 'guest'
export const DEMO_ID = 'demo'
export const DEMO_LOGIN = { account: 'uiux', password: '03' }
const demoAccount = { id: DEMO_ID, email: DEMO_LOGIN.account, name: '小凌' }

const normalize = (email) => String(email).trim().toLowerCase()

/** 每個欄位各自的錯誤：{ name?, email?, password? }；全部正確時是空物件 */
export function accountErrors({ name, email, password }) {
  const errors = {
    name: String(name || '').trim() ? '' : '請輸入暱稱',
    email: !normalize(email) ? '請輸入 Email' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalize(email)) ? '' : 'Email 格式不正確',
    password: validatePassword(password)
  }
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v))
}

export const validateAccount = (form) => Object.values(accountErrors(form))[0] || ''

export function validatePassword(password) {
  return String(password || '').length < 8 ? '密碼至少需要 8 個字元' : ''
}

export const useAuthStore = defineStore('auth', {
  persist: true,
  migrate: (saved) => ({ ...saved, userId: saved.userId ?? (saved.isLoggedIn ? DEMO_ID : GUEST_ID) }),
  state: () => ({ userId: GUEST_ID, accounts: [], demoName: demoAccount.name }),
  getters: {
    account: (state) =>
      state.userId === DEMO_ID
        ? { ...demoAccount, name: state.demoName }
        : state.accounts.find((a) => a.id === state.userId) || null,
    isLoggedIn() { return Boolean(this.account) },
    hasAccount: (state) => (email) => normalize(email) === DEMO_LOGIN.account || state.accounts.some((a) => a.email === normalize(email)),
    isDemo: (state) => state.userId === DEMO_ID,
    userName() { return this.account?.name || '' }
  },
  actions: {
    /** 註冊成功回傳帳號 id；失敗丟出可直接顯示的錯誤 */
    async register({ name, email, password }) {
      const error = validateAccount({ name, email, password })
      if (error) throw new Error(error)
      const mail = normalize(email)
      if (this.accounts.some((a) => a.email === mail)) throw new Error('這個 Email 已經註冊過，請直接登入')
      const secret = await hashPassword(password)
      const id = `u${Date.now().toString(36)}`
      this.accounts.push({ id, email: mail, name: name.trim(), createdAt: new Date().toISOString(), ...secret })
      return id
    },
    /** 帳密正確時回傳帳號 id，否則 null；真正切換身分由 session.js 處理 */
    async verify(email, password) {
      const mail = normalize(email)
      if (mail === DEMO_LOGIN.account) return password === DEMO_LOGIN.password ? DEMO_ID : null
      const found = this.accounts.find((a) => a.email === mail)
      return found && (await verifyPassword(password, found)) ? found.id : null
    },
    rename(name) {
      const value = name.trim()
      if (!value) throw new Error('請輸入暱稱')
      if (this.isDemo) this.demoName = value
      else this.accounts.find((a) => a.id === this.userId).name = value
    },
    async changePassword(current, next) {
      const target = this.accounts.find((a) => a.id === this.userId)
      if (!target || !(await verifyPassword(current, target))) throw new Error('目前的密碼不正確')
      const error = validatePassword(next)
      if (error) throw new Error(error)
      Object.assign(target, await hashPassword(next))
    }
  }
})
