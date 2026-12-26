import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { signOut } from '../stores/session.js'
import { useToast } from './useToast.js'

/** 登出：先回首頁再換身分，需要登入的頁面才不會空一下。pause 是讓人看清楚「登出中」的時間 */
export function useLogout({ pause = 0 } = {}) {
  const router = useRouter()
  const { toast } = useToast()
  const leaving = ref(false)

  async function logout() {
    if (leaving.value) return
    leaving.value = true
    try {
      await signOut(async () => {
        await new Promise((resolve) => setTimeout(resolve, pause))
        await router.push({ name: 'home' })
      })
      toast('已登出')
    } catch (error) {
      toast(error.message, { type: 'error', duration: 6000 })
    }
    leaving.value = false
  }
  return { leaving, logout }
}
