/** 訂單金額（純函式）。順序：小計 → 平台優惠 5% → 折價券；折到 0 元為止 */
export const PLATFORM_RATE = 0.05

/** 不能使用時回傳原因，可以使用時回傳空字串 */
export function couponProblem(coupon, subtotal) {
  if (coupon.status === 'used') return '已使用'
  if (coupon.status === 'expired') return '已過期'
  if (coupon.minSpend && subtotal < coupon.minSpend) return `需滿 NT$${coupon.minSpend.toLocaleString('en-US')}`
  return ''
}

export function calculateTotals(prices, coupon = null) {
  const subtotal = prices.reduce((s, p) => s + p, 0)
  const platformDiscount = Math.round(subtotal * PLATFORM_RATE)
  const rest = subtotal - platformDiscount
  let couponDiscount = 0
  if (coupon && !couponProblem(coupon, subtotal)) {
    couponDiscount = Math.min(rest, coupon.type === 'percent' ? Math.round((rest * coupon.value) / 100) : coupon.value)
  }
  return { subtotal, platformDiscount, couponDiscount, total: rest - couponDiscount }
}
