import { defineStore } from 'pinia'

/* 示範帳號；第三階段接後端後改為真正的驗證 */
const VALID_ACCOUNT = 'uiux'
const VALID_PASSWORD = '03'
const DISPLAY_NAME = '小凌'

export const useAuthStore = defineStore('auth', {
  persist: true,
  state: () => ({ isLoggedIn: false, userName: '' }),
  actions: {
    login(account, password) {
      if (account !== VALID_ACCOUNT || password !== VALID_PASSWORD) return false
      this.isLoggedIn = true
      this.userName = DISPLAY_NAME
      return true
    },
    logout() {
      this.isLoggedIn = false
      this.userName = ''
    }
  }
})
