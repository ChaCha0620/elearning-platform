/**
 * Pinia 外掛：把 store 存進 localStorage，重新整理或開新分頁都讀得回來。
 * 之後接後端時，只要換掉這一層。
 *
 *   persist: true    全站共用一份（帳號清單、問答區）
 *   persist: 'user'  每個帳號各一份；切換帳號時自動換成該帳號的資料
 *   seed(userId)     該帳號第一次使用時的初始資料（示範帳號用）
 *   migrate(saved)   把舊格式轉成目前格式
 */
import { reactive, watch } from 'vue'
import { DEMO_ID, useAuthStore } from './auth.js'

const PREFIX = 'xueyidian:'

function read(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

/** 目前存不進去的 key（空間滿了，或瀏覽器不讓網站存資料）；照常運作，由 App.vue 提醒使用者 */
export const unsaved = reactive(new Set())

function write(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    unsaved.delete(key)
  } catch {
    unsaved.add(key)
  }
}

/* 示範帳號沿用沒有後綴的 key，多帳號功能上線前的紀錄才接得上 */
function userKey(storeId, userId) {
  return PREFIX + storeId + (userId === DEMO_ID ? '' : `:${userId}`)
}

/** 刪除帳號時清掉它的所有資料 */
export function removeUserData(userId) {
  if (userId === DEMO_ID) return
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX) && k.endsWith(`:${userId}`))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    /* 瀏覽器不讓網站存資料時，本來就沒有東西要刪 */
  }
}

export function persistPlugin({ store, options, pinia }) {
  if (!options.persist) return
  const auth = options.persist === 'user' ? useAuthStore(pinia) : null
  const key = () => (auth ? userKey(store.$id, auth.userId) : PREFIX + store.$id)
  let loading = false

  const defaults = () => ({ ...options.state(), ...options.seed?.(auth?.userId) })

  const load = () => {
    const raw = read(key())
    const saved = raw && options.migrate ? options.migrate(raw) : raw
    const base = defaults()
    loading = true
    for (const k of Object.keys(base)) store.$state[k] = saved && k in saved ? saved[k] : base[k]
    loading = false
    if (!saved) write(key(), store.$state)
  }

  load()
  if (auth) watch(() => auth.userId, load, { flush: 'sync' })

  store.$subscribe((_, state) => { if (!loading) write(key(), state) }, { detached: true, flush: 'sync' })

  /* 其他分頁改了資料時同步過來，避免舊分頁把新進度蓋掉 */
  window.addEventListener('storage', (e) => {
    if (e.key === key() && e.newValue) load()
  })

  return {
    /** 還原成初始資料；示範帳號會重新產生示範紀錄 */
    $restore: () => store.$patch((state) => { Object.assign(state, defaults()) }),
    /** 把備份裡的資料轉成目前的格式（不會存進去）：少的欄位留空白，種類不對就丟出錯誤 */
    $parse(raw) {
      const saved = options.migrate ? options.migrate(raw) : raw
      return Object.fromEntries(Object.entries(options.state()).map(([k, blank]) => {
        const value = saved[k] ?? blank
        if (typeof value !== typeof blank || Array.isArray(value) !== Array.isArray(blank)) throw new TypeError(k)
        return [k, value]
      }))
    }
  }
}
