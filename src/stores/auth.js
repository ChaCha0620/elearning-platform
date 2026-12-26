import { defineStore } from 'pinia'
import { emailProblem, nameProblem, normalizeEmail, passwordProblem } from '../utils/accountRules.js'
import { api } from '../utils/api.js'
import { features } from '../utils/features.js'
import { hashPassword, verifyPassword } from '../utils/password.js'

/**
 * 目前是誰。帳號有三種：
 *   示範帳號    小凌，紀錄只在這個瀏覽器
 *   雲端帳號    有後端時（features.accounts）；真正的登入狀態在瀏覽器讀不到的 Cookie，這裡只記得名字
 *   本機帳號    沒有後端時，帳號與紀錄都只在這個瀏覽器
 */
export const GUEST_ID = 'guest'
export const DEMO_ID = 'demo'
const DEMO_LOGIN = { account: 'uiux', password: '03' }
const demoAccount = { id: DEMO_ID, email: DEMO_LOGIN.account, name: '小凌' }

export const isDemoLogin = ({ email, password }) => normalizeEmail(email) === DEMO_LOGIN.account && password === DEMO_LOGIN.password

/** 每個欄位各自的錯誤：{ name?, email?, password? }；全部正確時是空物件 */
export function accountErrors({ name, email, password }) {
  const errors = { name: nameProblem(name), email: emailProblem(email), password: passwordProblem(password, email) }
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v))
}

const refuse = (problem) => { if (problem) throw new Error(problem) }

export const useAuthStore = defineStore('auth', {
  persist: true,
  migrate: (saved) => ({ ...saved, userId: saved.userId ?? (saved.isLoggedIn ? DEMO_ID : GUEST_ID) }),
  /* cloud：登入的雲端帳號 { id, email, name, createdAt } */
  state: () => ({ userId: GUEST_ID, accounts: [], demoName: demoAccount.name, cloud: null }),
  getters: {
    account: (state) => {
      if (state.userId === DEMO_ID) return { ...demoAccount, name: state.demoName }
      if (features.accounts) return state.cloud?.id === state.userId ? state.cloud : null
      return state.accounts.find((a) => a.id === state.userId) || null
    },
    isLoggedIn() { return Boolean(this.account) },
    isDemo: (state) => state.userId === DEMO_ID,
    /** 紀錄會同步到雲端的帳號 id，其他情況是空字串 */
    cloudId() { return features.accounts && this.isLoggedIn && !this.isDemo ? this.userId : '' },
    userName() { return this.account?.name || '' },
    /** 這個瀏覽器有沒有這個帳號 */
    hasAccount: (state) => (email) => normalizeEmail(email) === DEMO_LOGIN.account || state.accounts.some((a) => a.email === normalizeEmail(email))
  },
  actions: {
    /** 回到訪客；登出的完整流程在 session.js */
    leave() {
      this.$patch({ userId: GUEST_ID, cloud: null })
    },
    /** 建立本機帳號，成功回傳 id；失敗丟出可直接顯示的錯誤。雲端帳號的註冊與登入在 session.js */
    async register({ name, email, password }) {
      refuse(Object.values(accountErrors({ name, email, password }))[0])
      const mail = normalizeEmail(email)
      if (this.accounts.some((a) => a.email === mail)) throw new Error('這個 Email 已經註冊過，請直接登入')
      const secret = await hashPassword(password)
      const id = `u${Date.now().toString(36)}`
      this.accounts.push({ id, email: mail, name: name.trim(), createdAt: new Date().toISOString(), ...secret })
      return id
    },
    /** 帳密正確時回傳示範帳號或本機帳號的 id，否則 null；真正切換身分由 session.js 處理 */
    async verify(email, password) {
      if (isDemoLogin({ email, password })) return DEMO_ID
      const found = this.accounts.find((a) => a.email === normalizeEmail(email))
      return found && (await verifyPassword(password, found)) ? found.id : null
    },
    async rename(name) {
      refuse(nameProblem(name))
      const value = name.trim()
      if (this.isDemo) this.demoName = value
      else if (this.cloudId) this.cloud = (await api('/auth/me', { method: 'PATCH', body: { name: value } })).user
      else this.accounts.find((a) => a.id === this.userId).name = value
    },
    /** 雲端帳號換密碼後，其他裝置會登出；回傳登出了幾個 */
    async changePassword(current, next) {
      refuse(passwordProblem(next, this.account.email))
      if (this.cloudId) return (await api('/auth/password', { method: 'POST', body: { current, next } })).signedOut
      const target = this.accounts.find((a) => a.id === this.userId)
      if (!target || !(await verifyPassword(current, target))) throw new Error('目前的密碼不正確')
      Object.assign(target, await hashPassword(next))
      return 0
    }
  }
})
