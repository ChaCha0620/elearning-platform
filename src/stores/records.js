/** 把目前帳號的 store 切成一筆一筆的紀錄，以及把紀錄放回 store；怎麼切寫在 utils/records.js */
import { toRaw } from 'vue'
import { recordFields, WORKS } from '../utils/records.js'
import { userStores } from './backup.js'

const WORK = `${WORKS}/`
export const isWork = (key) => key.startsWith(WORK)

/** Map { 名稱 → 內容 } */
export function readRecords() {
  const stores = userStores()
  const records = new Map()
  for (const [id, fields] of Object.entries(recordFields)) {
    const state = toRaw(stores[id].$state)
    for (const field of fields) {
      if (`${id}.${field}` !== WORKS) records.set(`${id}.${field}`, state[field])
      else for (const [name, work] of Object.entries(state[field])) records.set(WORK + name, work)
    }
  }
  return records
}

/** 還沒有人改過時的內容 */
export function blankRecord(key) {
  if (isWork(key)) return null
  const [id, field] = key.split('.')
  return userStores()[id].$blank()[field]
}

/** 一次放回多筆，畫面只更新一次；格式不對的那個 store 會略過 */
export function writeRecords(records) {
  const stores = userStores()
  const changes = {}
  for (const [key, value] of records) {
    const [id, field] = key.split('/')[0].split('.')
    const change = (changes[id] ??= {})
    if (!isWork(key)) {
      change[field] = value
      continue
    }
    change[field] ??= { ...toRaw(stores[id].$state)[field] }
    const name = key.slice(WORK.length)
    if (value) change[field][name] = value
    else delete change[field][name]
  }
  for (const [id, change] of Object.entries(changes)) {
    try {
      const ready = stores[id].$parse({ ...toRaw(stores[id].$state), ...change })
      stores[id].$patch((state) => { for (const field of Object.keys(change)) state[field] = ready[field] })
    } catch (error) {
      console.error(`雲端的 ${id} 紀錄讀不懂，保留這台裝置上的`, error)
    }
  }
}
