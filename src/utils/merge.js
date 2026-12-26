/** 把兩台裝置各自改過的資料合起來（純函式）；資料都是 JSON 的內容 */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/** 內容相不相同；物件的欄位順序不影響 */
export function same(a, b) {
  if (a === b) return true
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i]))
  if (!isObject(a) || !isObject(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
}

/** 兩邊把同一個值改成不同的樣子時，留哪一個 */
export const newer = (local, remote, localIsNewer) => (localIsNewer ? local : remote)
/** 分數取高的，日期取早的：成績記最好的一次，完成與解鎖記第一次 */
export const best = (local, remote) => {
  if (local == null || remote == null) return local ?? remote
  if (typeof local === 'number') return Math.max(local, remote)
  return local < remote ? local : remote
}

function mergeObjects(base, local, remote, localIsNewer, settle) {
  const out = {}
  for (const key of new Set([...Object.keys(remote), ...Object.keys(local)])) {
    const value = merge3(base[key], local[key], remote[key], localIsNewer, settle)
    if (value !== undefined) out[key] = value
  }
  return out
}

/* 清單的順序跟著另一邊，自己新增的接在後面 */
function mergeById(base, local, remote, localIsNewer, settle) {
  const index = (list) => Object.fromEntries(list.map((item) => [`#${item.id}`, item]))
  return Object.values(mergeObjects(index(base), index(local), index(remote), localIsNewer, settle))
}

function mergeSets(base, local, remote) {
  const [was, mine] = [new Set(base), new Set(local)]
  return [...new Set([...remote.filter((v) => mine.has(v) || !was.has(v)), ...local.filter((v) => !was.has(v))])]
}

/**
 * 三方合併：base 是上次同步時的樣子，local 與 remote 是兩邊現在的樣子。
 * 只有一邊改過就用那一邊；兩邊都改過時，盡量兩邊的改動都留下：
 *   物件              每個欄位各自合併
 *   有 id 的清單       每一筆各自合併
 *   數字或文字的清單    當成集合，兩邊加的都留，任一邊拿掉的就拿掉
 *   同一個值          由 settle 決定
 * 一邊刪除、另一邊修改時留下修改的：寧可多留，也不要弄丟。
 */
export function merge3(base, local, remote, localIsNewer = true, settle = newer) {
  if (same(local, remote) || same(remote, base)) return local
  if (same(local, base) || local === undefined) return remote
  if (remote === undefined) return local
  if (isObject(local) && isObject(remote)) return mergeObjects(isObject(base) ? base : {}, local, remote, localIsNewer, settle)
  if (Array.isArray(local) && Array.isArray(remote)) {
    const was = Array.isArray(base) ? base : []
    const all = [...was, ...local, ...remote]
    if (all.every((v) => isObject(v) && v.id != null)) return mergeById(was, local, remote, localIsNewer, settle)
    if (!all.some((v) => v !== null && typeof v === 'object')) return mergeSets(was, local, remote)
  }
  return settle(local, remote, localIsNewer)
}
