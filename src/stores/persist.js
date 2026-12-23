/**
 * Pinia 外掛：store 選項寫 persist: true，就會把 state 存進 localStorage，
 * 重新整理或開新分頁都讀得回來。之後接後端時，只要換掉這一層。
 */
const PREFIX = 'xueyidian:'

function read(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

function write(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    /* 隱私模式或容量已滿：照常運作，只是不會保存 */
  }
}

export function persistPlugin({ store, options }) {
  if (!options.persist) return
  const key = PREFIX + store.$id

  const apply = (saved) => {
    for (const k of Object.keys(store.$state)) {
      if (k in saved) store.$state[k] = saved[k]
    }
  }

  const saved = read(key)
  if (saved) apply(saved)
  else write(key, store.$state)

  store.$subscribe((_, state) => write(key, state), { detached: true, flush: 'sync' })

  /* 其他分頁改了資料時同步過來，避免舊分頁把新進度蓋掉 */
  window.addEventListener('storage', (e) => {
    if (e.key !== key || !e.newValue) return
    const next = read(key)
    if (next) apply(next)
  })
}
