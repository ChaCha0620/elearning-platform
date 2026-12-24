/** 還沒送出的文字暫存在這個分頁；瀏覽器不讓網站存資料時照常運作，只是不會保留 */
export function readDraft(key) {
  try {
    return sessionStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

export function saveDraft(key, text) {
  try {
    if (text) sessionStorage.setItem(key, text)
    else sessionStorage.removeItem(key)
  } catch {
    /* 同上 */
  }
}
