/** 切換身分：註冊、登入、登出、刪除帳號。訪客的購物車、收藏、測驗結果與選課條件會帶進帳號 */
import { api } from '../utils/api.js'
import { features } from '../utils/features.js'
import { DEMO_ID, GUEST_ID, isDemoLogin, useAuthStore } from './auth.js'
import { useCartStore } from './cart.js'
import { removeUserData } from './persist.js'
import { useProfileStore } from './profile.js'
import { useSyncStore } from './sync.js'

/* 先記下訪客的選擇並清空；回傳把它們放進目前帳號的函式 */
function takeGuestChoices() {
  const cart = useCartStore()
  const profile = useProfileStore()
  const guest = {
    cartIds: [...cart.ids], favorites: [...profile.favorites], known: [...profile.known],
    selfSkills: { ...profile.selfSkills }, quiz: profile.quiz, prefs: profile.prefs
  }
  cart.$reset()
  profile.$reset()
  return () => {
    guest.cartIds.forEach((id) => cart.addToCart(id))
    guest.favorites.forEach((id) => { if (!profile.isFavorite(id)) profile.toggleFavorite(id) })
    if (guest.quiz) profile.quiz = guest.quiz
    profile.known = [...new Set([...profile.known, ...guest.known])]
    if (guest.prefs) profile.applyDiagnosis(guest)
  }
}

function switchTo(change) {
  const give = useAuthStore().userId === GUEST_ID ? takeGuestChoices() : null
  change()
  give?.()
}

/** 換成示範帳號或本機帳號 */
export const enterAccount = (userId) => switchTo(() => { useAuthStore().userId = userId })
export const enterDemo = () => enterAccount(DEMO_ID)

export const leaveAccount = () => useAuthStore().leave()

/** 註冊並登入。失敗時丟出可以直接顯示的錯誤，field 是哪一個欄位 */
export async function signUp(form) {
  const auth = useAuthStore()
  if (!features.accounts) return enterAccount(await auth.register(form))
  const { user } = await api('/auth/register', { method: 'POST', body: form })
  switchTo(() => auth.$patch({ cloud: user, userId: user.id }))
}

/** 登入；帳號或密碼不對時丟出錯誤 */
export async function signIn(form) {
  const auth = useAuthStore()
  if (!features.accounts || isDemoLogin(form)) {
    const id = await auth.verify(form.email, form.password)
    if (!id) throw Object.assign(new Error('密碼不正確，再試一次'), { field: 'password' })
    return enterAccount(id)
  }
  const { user } = await api('/auth/login', { method: 'POST', body: form })
  /* 收不回來也先登入：同步會再試，畫面上看得到狀態 */
  const restore = await useSyncStore().fetchFor(user.id).catch(() => null)
  switchTo(() => {
    auth.$patch({ cloud: user, userId: user.id })
    restore?.()
  })
}

/** 登出。雲端帳號要先把紀錄傳完，並清掉這台裝置上的副本；beforeLeave 在換身分之前執行，例如先換頁 */
export async function signOut(beforeLeave) {
  const auth = useAuthStore()
  const id = auth.cloudId
  let complete = false
  if (id) {
    const sync = useSyncStore()
    const error = await sync.syncNow()
    if (!auth.cloudId) return // 登入早就過期了
    if (error?.code === 'offline') throw new Error('目前連不上伺服器。等連上網路再登出，紀錄才不會漏掉')
    complete = !error && !sync.waiting
    await api('/auth/logout', { method: 'POST' })
    sync.stop()
  }
  await beforeLeave?.()
  leaveAccount()
  if (complete) removeUserData(id)
}

/** 刪除帳號與它的所有紀錄；雲端帳號要再輸入一次密碼 */
export async function deleteAccount(password, beforeLeave) {
  const auth = useAuthStore()
  const id = auth.userId
  if (auth.cloudId) {
    await api('/auth/delete', { method: 'POST', body: { password } })
    useSyncStore().stop()
  }
  await beforeLeave?.()
  leaveAccount()
  auth.accounts = auth.accounts.filter((a) => a.id !== id)
  removeUserData(id)
}
