/**
 * 同步：畫面照常讀寫這台裝置上的資料，這裡在背景把它和雲端（server/sync.js）對齊。
 *
 * 每一筆都記得「上次和雲端一致時的樣子」（basis），和現在比一比就知道改了哪些；
 * 雲端也改過同一筆時，用三方合併把兩邊的改動都留下（utils/merge.js）。
 * 沒有網路時照常使用，改動留在這台裝置，連上後再補傳。
 *
 * 只在打開網站、回到這個分頁、恢復連線與自己有改動時同步，不會定時去問：
 * 免費方案的資料庫閒置時會休眠，一直問就休息不了。
 */
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useLogin } from '../composables/useLogin.js'
import { useToast } from '../composables/useToast.js'
import { api } from '../utils/api.js'
import { fingerprint } from '../utils/fingerprint.js'
import { same } from '../utils/merge.js'
import { BATCH_MAX, isRecordKey, mergeRecord, RECORD_MAX } from '../utils/records.js'
import { useAuthStore } from './auth.js'
import { userStores } from './backup.js'
import { dropUserData, readUserData, unsaved, writeUserData } from './persist.js'
import { blankRecord, isWork, readRecords, writeRecords } from './records.js'

const SECOND = 1000
const NOTICE = 1.5 * SECOND // 改動之後等一下，連續的動作一起送
const LAZY = 60 * SECOND // 只有播放位置在變時不急著送
const FRESH = 60 * SECOND // 剛同步過就不用再問
const RETRY = [15, 60, 300, 900].map((s) => s * SECOND)
const CHANGES_MAX = 300 // 一個請求最多幾筆
const LEAVING_MAX = 20_000 // 關閉分頁時，瀏覽器只讓很小的請求送完

const isLazy = ({ key }) => key === 'learning.positions' || key === 'learning.lastLessons'

/* 作業裡有圖片，只記指紋；同一份作業不用重算 */
const prints = new WeakMap()
function printOf(work) {
  if (!work) return null
  if (!prints.has(work)) prints.set(work, fingerprint([work.text, work.link, work.submittedAt, work.image].join('\n')))
  return prints.get(work)
}
const textOf = (key, value) => (isWork(key) ? String(printOf(value)) : JSON.stringify(value))
const entry = (key, rev, data) => (isWork(key) ? { rev, print: printOf(data) } : { rev, data: structuredClone(data) })

export const useSyncStore = defineStore('sync', () => {
  const auth = useAuthStore()
  /** synced 已同步｜busy 同步中｜offline 連不上｜problem 有東西傳不上去，原因在 problem */
  const status = ref('synced')
  const problem = ref('')
  /** 還沒傳上去的筆數 */
  const waiting = ref(0)

  /*
   * 目前同步的帳號；換帳號時整個換掉
   *   rev      收到雲端的第幾版
   *   basis    { 名稱: { rev, data } }  上次和雲端一致時的樣子；作業是 { rev, print }
   *   touched  { 名稱: 時間 }           還沒傳上去的，最後一次是什麼時候改的
   *   seen     Map { 名稱 → 文字 }      上次看的時候的樣子，用來判斷又改了沒有
   */
  let me = null
  let noticing = null
  let timer = null
  let due = 0
  let running = null
  let tries = 0
  let checkedAt = 0

  const basisData = (key) => (me.basis[key] ? me.basis[key].data : blankRecord(key))
  const isSynced = (key, value) => (isWork(key) ? printOf(value) === (me.basis[key]?.print ?? null) : same(value, basisData(key)))

  /** 看看這台裝置改了什麼；回傳要傳上去的 [{ key, base, at, data }] */
  function look() {
    const now = new Date().toISOString()
    const records = readRecords()
    const changes = []
    let tooBig = false
    /* 撤回的作業現在看不到，要從 basis 找回來 */
    for (const key of new Set([...records.keys(), ...Object.keys(me.basis).filter(isWork)])) {
      const value = records.get(key)
      const text = textOf(key, value)
      const edited = me.seen.has(key) && me.seen.get(key) !== text
      me.seen.set(key, text)
      if (isSynced(key, value)) {
        delete me.touched[key]
        continue
      }
      if (edited || !me.touched[key]) me.touched[key] = now
      const json = JSON.stringify(value ?? null)
      if (json.length > RECORD_MAX) tooBig = true
      else changes.push({ key, base: me.basis[key]?.rev ?? 0, at: me.touched[key], json })
    }
    waiting.value = Object.keys(me.touched).length
    problem.value = tooBig ? '有一份作業的圖片太大，只存在這台裝置' : ''
    return changes
  }

  /* 送出的內容另外複製一份，等待回答時使用者可能又改了 */
  function pack(changes, max) {
    const batch = []
    let size = 0
    for (const { json, ...change } of changes) {
      if (batch.length >= CHANGES_MAX || (size + json.length > max && (batch.length || max < BATCH_MAX))) break
      size += json.length
      batch.push({ ...change, data: JSON.parse(json) })
    }
    return batch
  }

  /* 這台裝置沒存成功時，同步到哪裡也不能記，否則下次打開會把少掉的當成刪除 */
  function save() {
    if (!unsaved.size) writeUserData('sync', me.id, { rev: me.rev, basis: me.basis, touched: me.touched })
  }

  /** 收下雲端的回答：記住已經傳上去的，合併別的裝置改過的 */
  function accept(reply, since, sent = []) {
    if (since !== me.rev) return
    if (reply.rev < me.rev) {
      /* 雲端的資料庫重來過：當成第一次同步，兩邊合併 */
      Object.assign(me, { rev: 0, basis: {} })
      return
    }
    const local = readRecords()
    const incoming = new Map()
    for (const { key, data } of sent) if (key in reply.saved) me.basis[key] = entry(key, reply.saved[key], data)
    for (const { key, data, rev, at } of reply.records) {
      if (!isRecordKey(key)) continue // 網站更新後才有的欄位，舊分頁不認得
      const mine = local.get(key) ?? null
      const kept = isSynced(key, mine)
      incoming.set(key, kept ? data : mergeRecord(key, basisData(key), mine, data, me.touched[key] > at))
      me.basis[key] = entry(key, rev, data)
    }
    me.rev = reply.rev
    if (!same(auth.cloud, reply.user)) auth.cloud = reply.user
    if (incoming.size) {
      writeRecords(incoming)
      const now = readRecords()
      for (const key of incoming.keys()) me.seen.set(key, textOf(key, now.get(key)))
    }
    save()
  }

  /** 送出與收回，直到兩邊一樣 */
  async function exchange(max = BATCH_MAX) {
    const owner = me
    const leaving = max < BATCH_MAX
    for (let round = 0; round < 50; round++) {
      const sent = pack(look(), max)
      if (!sent.length && (round || leaving)) return
      const since = me.rev
      const reply = await api('/sync', { method: 'POST', body: { user: me.id, since, changes: sent }, keepalive: leaving })
      if (me !== owner) return
      accept(reply, since, sent)
      if (leaving) return
    }
  }

  /* 其他分頁可能剛改過或剛同步過，先讀最新的 */
  function reread() {
    Object.values(userStores()).forEach((store) => store.$refresh())
    const saved = unsaved.size ? null : readUserData('sync', me.id)
    if (saved?.rev > me.rev) Object.assign(me, { rev: saved.rev, basis: saved.basis })
  }

  function done() {
    if (!me) return null
    look()
    tries = 0
    checkedAt = Date.now()
    status.value = problem.value ? 'problem' : 'synced'
    return null
  }

  function failed(error) {
    if (!me) return error
    if (error.status === 401 || error.code === 'other_account') {
      auth.leave()
      useToast().toast(error.message, { type: 'error', group: 'account', action: '登入', onAction: () => useLogin().openLogin(), duration: 10_000 })
      return error
    }
    if (!error.code) console.error('同步失敗', error)
    status.value = error.code === 'offline' ? 'offline' : 'problem'
    problem.value = error.code ? error.message : '同步時出了點問題，稍後會再試一次'
    if (waiting.value) schedule(RETRY[Math.min(tries++, RETRY.length - 1)])
    return error
  }

  /** 馬上同步。兩邊都對齊時回傳 null，否則是失敗的原因 */
  function syncNow() {
    if (!me) return Promise.resolve(null)
    clearTimeout(timer)
    timer = null
    if (!running) {
      status.value = 'busy'
      const work = async () => {
        if (!me) return
        reread()
        await exchange()
      }
      /* 同一個瀏覽器開好幾個分頁時，一次只有一個在同步 */
      running = Promise.resolve(globalThis.navigator?.locks ? navigator.locks.request('xueyidian:sync', work) : work())
        .then(done, failed).finally(() => { running = null })
    }
    return running
  }

  function schedule(ms) {
    const at = Date.now() + ms
    if (timer && due <= at) return
    clearTimeout(timer)
    due = at
    timer = setTimeout(syncNow, ms)
  }

  /* store 有變動時不馬上比對：連續的動作一起看一次就好 */
  function notice() {
    if (!me || noticing) return
    noticing = setTimeout(() => {
      noticing = null
      if (!me) return
      const changes = look()
      save()
      if (changes.length) schedule(changes.every(isLazy) ? LAZY : 0)
    }, NOTICE)
  }

  function stop() {
    clearTimeout(timer)
    timer = null
    me = null
    waiting.value = 0
    status.value = 'synced'
    problem.value = ''
  }

  /** 換成目前登入的帳號；不是雲端帳號時停止同步 */
  function begin() {
    stop()
    if (!auth.cloudId) return
    /* 這台裝置少了任何一份紀錄時，全部重新收一次，不能把少掉的當成刪除 */
    const complete = Object.values(userStores()).map((store) => store.$refresh()).every(Boolean)
    if (!complete) dropUserData('sync', auth.cloudId)
    const saved = readUserData('sync', auth.cloudId)
    me = { id: auth.cloudId, rev: saved?.rev ?? 0, basis: saved?.basis ?? {}, touched: saved?.touched ?? {}, seen: new Map() }
    look()
    schedule(0)
  }

  /* 離開或切到別的地方：還沒送的先送，送不完的留到下次 */
  function leave() {
    if (!me || running) return
    const pending = look().length
    save()
    if (pending) exchange(LEAVING_MAX).then(done, () => {})
  }

  /** 網站打開時呼叫一次 */
  function start() {
    Object.values(userStores()).forEach((store) => store.$subscribe(notice, { detached: true, flush: 'sync' }))
    watch(() => auth.cloudId, begin, { immediate: true, flush: 'sync' })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') leave()
      else if (me && (waiting.value || Date.now() - checkedAt > FRESH)) schedule(0)
    })
    window.addEventListener('pagehide', leave)
    window.addEventListener('online', () => { if (me) schedule(0) })
  }

  /** 登入時先收回雲端的紀錄再換身分，畫面才不會先空一下 */
  async function fetchFor(userId) {
    const since = readUserData('sync', userId)?.rev ?? 0
    const reply = await api('/sync', { method: 'POST', body: { user: userId, since, changes: [] } })
    return () => { if (me?.id === userId) accept(reply, since) }
  }

  return { status, problem, waiting, start, stop, syncNow, fetchFor }
})
