import { storeToRefs } from 'pinia'
import { useAuthStore } from '../stores/auth.js'
import { leaveAccount } from '../stores/session.js'

export function useAuth() {
  const { isLoggedIn, isDemo, userId, userName, account } = storeToRefs(useAuthStore())
  return { isLoggedIn, isDemo, userId, userName, account, logout: leaveAccount }
}
