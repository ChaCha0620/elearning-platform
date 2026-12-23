import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { calculateTotals } from '../utils/pricing.js'
import { useCartStore } from './cart.js'
import { useLearningStore } from './learning.js'
import { useRewardsStore } from './rewards.js'

export const paymentMethods = [
  { value: 'card', label: '信用卡', icon: 'fa-regular fa-credit-card' },
  { value: 'transfer', label: 'ATM 轉帳', icon: 'fa-solid fa-building-columns' },
  { value: 'wallet', label: '行動支付', icon: 'fa-solid fa-mobile-screen' }
]

export const useOrdersStore = defineStore('orders', {
  persist: 'user',
  state: () => ({ list: [] }),
  actions: {
    /** 以目前購物車成立訂單：開通課程、核銷折價券、清空購物車 */
    checkout({ coupon = null, payment = 'card' } = {}) {
      const cart = useCartStore()
      const learning = useLearningStore()
      const items = cart.items
        .filter((i) => !learning.isOwned(i.id))
        .map((i) => ({ id: i.id, price: i.price ?? getCourse(i.id).priceValue }))
      if (!items.length) return null
      const totals = calculateTotals(items.map((i) => i.price), coupon)
      const now = new Date()
      const day = now.toLocaleDateString('sv').replaceAll('-', '')
      const order = {
        id: `XY${day}-${String(this.list.length + 1).padStart(3, '0')}`,
        createdAt: now.toISOString(), items, payment, ...totals,
        coupon: totals.couponDiscount ? coupon.label : ''
      }
      learning.enroll(items.map((i) => i.id))
      if (totals.couponDiscount) useRewardsStore().markUsed(coupon.name, order.id)
      this.list.unshift(order)
      cart.clearCart()
      return order
    }
  }
})
