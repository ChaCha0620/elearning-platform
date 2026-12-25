import { ref } from 'vue'

/** 課程頁的「加入這門課」與全站的黑色購物列都在畫面底部，同一時間只顯示一個 */
const purchasing = ref(false)
/** 頁面裡的總計與結帳鈕看得到的時候，底部的購物列先收起來，不會出現兩組一樣的 */
const checkoutInView = ref(false)

export const useBottomBar = () => ({ purchasing, checkoutInView })
