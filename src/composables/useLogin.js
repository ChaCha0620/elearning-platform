import { ref } from 'vue'

/** 全站共用一個登入視窗；onSuccess 讓使用者登入後接續原本要做的事 */
const loginRequest = ref(null)

export function useLogin() {
  return {
    loginRequest,
    /** mode 是 login、register 或 forgot（忘記密碼，有寄信功能時才有）；email 先填好 */
    openLogin: ({ message = '', mode = 'login', email = '', onSuccess = null } = {}) => { loginRequest.value = { message, mode, email, onSuccess } },
    closeLogin: () => { loginRequest.value = null }
  }
}
