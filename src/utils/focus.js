/*
 * 由程式移動焦點：換頁、關掉視窗或方塊換了位置之後，鍵盤與螢幕閱讀器從內容接著走，不必從頁首重來。
 * 這樣放上去的焦點不畫外框（style.css），外框留給使用者自己按 Tab 走到的元素。
 */
export function focusOn(el) {
  if (!el) return
  if (el.tabIndex < 0) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

/** 焦點隨著舊畫面一起消失時，放到新畫面的標題；使用者已經在操作別處就不動它 */
export function restoreFocus() {
  if (document.activeElement && document.activeElement !== document.body) return
  focusOn(document.querySelector('main h1') || document.querySelector('main'))
}
