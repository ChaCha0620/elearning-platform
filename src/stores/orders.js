import { defineStore } from 'pinia'
import { getCourse } from '../data/courses.js'
import { createDemoOrders } from '../data/demoLearning.js'
import { createId } from '../utils/id.js'
import { calculateTotals } from '../utils/pricing.js'
import { DEMO_ID } from './auth.js'
import { useCartStore } from './cart.js'
import { useLearningStore } from './learning.js'
import { useRewardsStore } from './rewards.js'
import { useScheduleStore } from './schedule.js'

export const paymentMethods = [
  { value: 'card', label: '信用卡', icon: 'credit-card' },
  { value: 'transfer', label: 'ATM 轉帳', icon: 'bank' },
  { value: 'wallet', label: '行動支付', icon: 'device-mobile-duotone' }
]

/* 鑑賞期：選錯了可以退，但不能整門上完再退 */
export const REFUND_DAYS = 7
export const REFUND_PROGRESS = 20

export const useOrdersStore = defineStore('orders', {
  persist: 'user',
  seed: (userId) => (userId === DEMO_ID ? { list: createDemoOrders() } : null),
  /* 舊訂單的平台優惠改稱組合優惠 */
  migrate: (saved) => ({
    list: (saved.list || []).map(({ platformDiscount, ...o }) => ({ ...o, bundleDiscount: o.bundleDiscount ?? platformDiscount ?? 0 }))
  }),
  /* list: { id, createdAt, payment, items: [{ id, price, refund? }], subtotal, bundleDiscount, couponDiscount, coupon, total } */
  state: () => ({ list: [] }),
  getters: {
    /** 不能退課時回傳原因，可以退回傳空字串 */
    refundProblem: () => (order, item) => {
      if (item.refund != null) return '已退課'
      if (Date.now() - Date.parse(order.createdAt) > REFUND_DAYS * 86400000) return `已超過 ${REFUND_DAYS} 天`
      const progress = useLearningStore().enrolledCourse(item.id)?.progress ?? 0
      return progress > REFUND_PROGRESS ? `進度已超過 ${REFUND_PROGRESS}%` : ''
    },
    /** 依實付金額的比例退回 */
    refundAmount: () => (order, item) => Math.round((order.total * item.price) / order.subtotal)
  },
  actions: {
    /** 退課：收回課程與它的學習紀錄，課表上的時段也一併拿掉；筆記保留 */
    refund(orderId, courseId) {
      const order = this.list.find((o) => o.id === orderId)
      const item = order?.items.find((i) => i.id === courseId)
      if (!item || this.refundProblem(order, item)) return null
      item.refund = this.refundAmount(order, item)
      useLearningStore().drop(courseId)
      useScheduleStore().removeCourse(courseId)
      return item.refund
    },
    /** 以目前購物車成立訂單：開通課程、核銷折價券、清空購物車 */
    checkout({ coupon = null, payment = 'card' } = {}) {
      const cart = useCartStore()
      const learning = useLearningStore()
      const items = cart.ids
        .filter((id) => !learning.isOwned(id))
        .map((id) => ({ id, price: getCourse(id).priceValue }))
      if (!items.length) return null
      const totals = calculateTotals(items.map((i) => i.price), coupon)
      const now = new Date()
      const day = now.toLocaleDateString('sv').replaceAll('-', '')
      const order = {
        /* 後四碼來自時間而不是流水號，兩台裝置離線時各自成立的訂單才不會撞號 */
        id: `XY${day}-${createId().slice(-4).toUpperCase()}`,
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
