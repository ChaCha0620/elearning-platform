/** 課程定價與訂單金額（純函式）。訂單順序：小計 → 組合優惠 → 折價券；折到 0 元為止 */

/**
 * 每小時單價：同一種程度，每門課的算法都一樣，不會有哪一門特別貴。
 * why 會顯示在課程頁，只寫這個程度的課真的有的內容。
 */
export const hourlyRates = {
  基礎: { rate: 100, why: '建立觀念、跟著練習，最後用測驗確認學會' },
  進階: { rate: 220, why: '處理工作上真正會遇到的情況' },
  實戰: { rate: 320, why: '從需求做到成品，照驗收清單完成一件作品' }
}
/** 時數 × 單價，四捨五入到百位再減 10（390、1,290…） */
export const priceOf = ({ level, hours }) => Math.round((hours * hourlyRates[level].rate) / 100) * 100 - 10

/** 自己選的組合就有折扣，不必整條路線都買 */
export const bundleTiers = [
  { count: 1, rate: 0.05, label: '95 折' },
  { count: 2, rate: 0.1, label: '9 折' },
  { count: 3, rate: 0.2, label: '8 折' },
  { count: 4, rate: 0.3, label: '7 折' }
]
export const tierOf = (count) => bundleTiers.findLast((t) => count >= t.count) || null
export const nextTier = (count) => bundleTiers.find((t) => t.count > count) || null

/** 不能使用時回傳原因，可以使用時回傳空字串 */
export function couponProblem(coupon, subtotal) {
  if (coupon.status === 'used') return '已使用'
  if (coupon.status === 'expired') return '已過期'
  if (coupon.minSpend && subtotal < coupon.minSpend) return `需滿 NT$${coupon.minSpend.toLocaleString('en-US')}`
  return ''
}

export function calculateTotals(prices, coupon = null) {
  const subtotal = prices.reduce((s, p) => s + p, 0)
  const bundleDiscount = Math.round(subtotal * (tierOf(prices.length)?.rate || 0))
  const rest = subtotal - bundleDiscount
  let couponDiscount = 0
  if (coupon && !couponProblem(coupon, subtotal)) {
    couponDiscount = Math.min(rest, coupon.type === 'percent' ? Math.round((rest * coupon.value) / 100) : coupon.value)
  }
  return { subtotal, bundleDiscount, couponDiscount, total: rest - couponDiscount }
}
