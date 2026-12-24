import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { calculateTotals } from '../utils/pricing.js'
import { useLearningStore } from './learning.js'

/** 購物車只存課程 id 與想用的折價券，價格與組合優惠都即時計算 */
export const useCartStore = defineStore('cart', {
  persist: 'user',
  migrate: (saved) => ({ ids: saved.ids ?? (saved.items || []).map((i) => i.id), coupon: saved.coupon || '' }),
  /* coupon：折價券名稱。先選券再選課也不會掉 */
  state: () => ({ ids: [], coupon: '' }),
  getters: {
    cartIds: (state) => new Set(state.ids),
    cartCount: (state) => state.ids.length,
    cartCourses: (state) => state.ids.map(getCourse),
    totals() { return calculateTotals(this.cartCourses.map((c) => c.priceValue)) }
  },
  actions: {
    /** 加入購物車；已擁有的課程會略過，避免重複購買 */
    addToCart(id) {
      if (getCourse(id) && !this.cartIds.has(id) && !useLearningStore().isOwned(id)) this.ids.push(id)
    },
    removeFromCart(id) {
      this.ids = this.ids.filter((i) => i !== id)
    },
    toggleCart(id) {
      if (this.cartIds.has(id)) this.removeFromCart(id)
      else this.addToCart(id)
    },
    clearCart() {
      this.ids = []
      this.coupon = ''
    }
  }
})
