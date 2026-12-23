import { defineStore } from 'pinia'
import { getCourse, formatPrice } from '../data/courses.js'
import { useLearningStore } from './learning.js'

const toNumber = (price) => Number(String(price).replace(/[^\d]/g, ''))

export const useCartStore = defineStore('cart', {
  persist: 'user',
  /* 只存 id；price 只有套用組合優惠時才有值，其餘沿用課程目錄的定價 */
  state: () => ({ items: [] }),
  getters: {
    cartIds: (state) => new Set(state.items.map((i) => i.id)),
    cartCount: (state) => state.items.length,
    cartCourses: (state) =>
      state.items.map(({ id, price }) => {
        const course = getCourse(id)
        return {
          id,
          title: course.title,
          provider: course.provider,
          image: course.image,
          price: formatPrice(price ?? course.priceValue),
          priceValue: price ?? course.priceValue,
          originalPrice: course.price
        }
      })
  },
  actions: {
    /** 加入購物車；已擁有的課程會略過，避免重複購買 */
    addToCart(id, { price } = {}) {
      if (!getCourse(id) || useLearningStore().isOwned(id)) return
      const item = { id, price: price == null ? null : toNumber(price) }
      const index = this.items.findIndex((i) => i.id === id)
      if (index >= 0) this.items[index] = item
      else this.items.push(item)
    },
    removeFromCart(id) {
      this.items = this.items.filter((i) => i.id !== id)
    },
    toggleCart(id, options) {
      if (this.cartIds.has(id)) this.removeFromCart(id)
      else this.addToCart(id, options)
    },
    clearCart() {
      this.items = []
    }
  }
})
