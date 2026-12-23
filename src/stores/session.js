/** 切換身分：登入、登出、刪除帳號。訪客的購物車、收藏與測驗結果會帶進帳號 */
import { GUEST_ID, useAuthStore } from './auth.js'
import { useCartStore } from './cart.js'
import { removeUserData } from './persist.js'
import { useProfileStore } from './profile.js'

export function enterAccount(userId) {
  const auth = useAuthStore()
  const cart = useCartStore()
  const profile = useProfileStore()
  const guest = auth.userId === GUEST_ID && {
    items: [...cart.items], favorites: [...profile.favorites], quiz: profile.quiz
  }
  if (guest) {
    cart.$reset()
    profile.$reset()
  }
  auth.userId = userId
  if (!guest) return
  guest.items.forEach((i) => cart.addToCart(i.id, { price: i.price }))
  guest.favorites.forEach((id) => { if (!profile.isFavorite(id)) profile.toggleFavorite(id) })
  if (guest.quiz) profile.quiz = guest.quiz
}

export function leaveAccount() {
  useAuthStore().userId = GUEST_ID
}

export function deleteAccount() {
  const auth = useAuthStore()
  const id = auth.userId
  leaveAccount()
  auth.accounts = auth.accounts.filter((a) => a.id !== id)
  removeUserData(id)
}
