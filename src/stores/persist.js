/**
 * Pinia 外掛：把 store 存進 localStorage，重新整理或開新分頁都讀得回來。
 * 有後端時，這裡是雲端紀錄在這台裝置上的副本，離線也能用；兩邊由 sync.js 對齊。
 *
 *   persist: true    全站共用一份（帳號清單、問答區）
 *   persist: 'user'  每個帳號各一份；切換帳號時自動換成該帳號的資料
 *   seed(userId)     該帳號第一次使用時的初始資料（示範帳號用）
 *   migrate(saved)   把舊格式轉成目前格式
 */
import { reactive, watch } from 'vue'
import { DEMO_ID, useAuthStore } from './auth.js'

const PREFIX = 'xueyidian:'

function readText(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function parse(text) {
  try {
    const data = JSON.parse(text)
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

/** 目前存不進去的 key（空間滿了，或瀏覽器不讓網站存資料）；照常運作，由 App.vue 提醒使用者 */
export const unsaved = reactive(new Set())

function writeText(key, text) {
  try {
    localStorage.setItem(key, text)
    return true
  } catch {
    return false
  }
}

function write(key, state) {
  const text = JSON.stringify(state)
  if (writeText(key, text)) unsaved.delete(key)
  else unsaved.add(key)
  return text
}

/* 示範帳號沿用沒有後綴的 key，多帳號功能上線前的紀錄才接得上 */
function userKey(storeId, userId) {
  return PREFIX + storeId + (userId === DEMO_ID ? '' : `:${userId}`)
}

/** 不是 store 的個人資料也放在一起，例如同步到哪裡了；讀不到時是 null */
export const readUserData = (name, userId) => parse(readText(userKey(name, userId)))
export const writeUserData = (name, userId, data) => writeText(userKey(name, userId), JSON.stringify(data))
export function dropUserData(name, userId) {
  try {
    localStorage.removeItem(userKey(name, userId))
  } catch {
    /* 瀏覽器不讓網站存資料時，本來就沒有東西要刪 */
  }
}

/** 刪除帳號時清掉它的所有資料 */
export function removeUserData(userId) {
  if (userId === DEMO_ID) return
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX) && k.endsWith(`:${userId}`))
      .forEach((k) => { localStorage.removeItem(k); unsaved.delete(k) })
  } catch {
    /* 瀏覽器不讓網站存資料時，本來就沒有東西要刪 */
  }
}

export function persistPlugin({ store, options, pinia }) {
  if (!options.persist) return
  const auth = options.persist === 'user' ? useAuthStore(pinia) : null
  const key = () => (auth ? userKey(store.$id, auth.userId) : PREFIX + store.$id)
  let loading = false
  /* 目前的內容來自哪個 key、當時的原文是什麼；fresh 表示那裡原本是空的 */
  let source = {}

  const defaults = () => ({ ...options.state(), ...options.seed?.(auth?.userId) })

  const load = () => {
    const name = key()
    const text = readText(name)
    const raw = parse(text)
    const saved = raw && options.migrate ? options.migrate(raw) : raw
    const base = defaults()
    loading = true
    for (const k of Object.keys(base)) store.$state[k] = saved && k in saved ? saved[k] : base[k]
    loading = false
    source = { name, fresh: !saved, text: saved ? text : write(name, store.$state) }
  }

  load()
  if (auth) watch(() => auth.userId, load, { flush: 'sync' })

  store.$subscribe((_, state) => { if (!loading) source = { ...source, name: key(), text: write(key(), state) } }, { detached: true, flush: 'sync' })

  /* 其他分頁改了資料時同步過來，避免舊分頁把新進度蓋掉 */
  window.addEventListener('storage', (e) => {
    if (e.key === key() && e.newValue) load()
  })

  return {
    /** 還原成初始資料；示範帳號會重新產生示範紀錄 */
    $restore: () => store.$patch((state) => { Object.assign(state, defaults()) }),
    /** 把備份或雲端的資料轉成目前的格式（不會存進去）：少的欄位留空白，種類不對就丟出錯誤 */
    $parse(raw) {
      const saved = options.migrate ? options.migrate(raw) : raw
      return Object.fromEntries(Object.entries(options.state()).map(([k, blank]) => {
        const value = saved[k] ?? blank
        if (typeof value !== typeof blank || Array.isArray(value) !== Array.isArray(blank)) throw new TypeError(k)
        return [k, value]
      }))
    },
    /** 每個欄位一開始的樣子 */
    $blank: options.state,
    /** 確認手上的是最新內容：別的分頁剛存過就重讀一次。回傳這台裝置上原本有沒有這份資料 */
    $refresh() {
      const name = key()
      if (source.name !== name || (!unsaved.has(name) && source.text !== readText(name))) load()
      return !source.fresh
    }
  }
}
