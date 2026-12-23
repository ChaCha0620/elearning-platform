import { ref } from 'vue'

/** 全站共用一個登入視窗；onSuccess 讓使用者登入後接續原本要做的事 */
const loginRequest = ref(null)

export function useLogin() {
  return {
    loginRequest,
    openLogin: ({ message = '', mode = 'login', onSuccess = null } = {}) => { loginRequest.value = { message, mode, onSuccess } },
    closeLogin: () => { loginRequest.value = null }
  }
}
