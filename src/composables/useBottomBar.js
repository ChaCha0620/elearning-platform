import { ref } from 'vue'

/** 課程頁的「加入這門課」與全站的黑色購物列都在畫面底部，同一時間只顯示一個 */
const purchasing = ref(false)

export const useBottomBar = () => ({ purchasing })
