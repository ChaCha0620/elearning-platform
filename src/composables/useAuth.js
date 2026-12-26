import { storeToRefs } from 'pinia'
import { useAuthStore } from '../stores/auth.js'

export function useAuth() {
  const { isLoggedIn, isDemo, userId, cloudId, userName, account } = storeToRefs(useAuthStore())
  return { isLoggedIn, isDemo, userId, cloudId, userName, account }
}
