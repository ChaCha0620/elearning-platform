/** 訂單金額（純函式）。順序：小計 → 組合優惠 → 折價券；折到 0 元為止 */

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
