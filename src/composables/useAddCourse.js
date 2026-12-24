import { ref } from 'vue'
import { missingPrereqs } from '../utils/fit.js'
import { useCart } from './useCart.js'
import { useFit } from './useFit.js'

/* 等待確認先修的課程；全站共用一個提醒視窗（掛在 App.vue） */
const pending = ref(null)

/** 全站共用的「加入／移除」：還缺先修時先提醒，都具備就直接加入 */
export function useAddCourse() {
  const { user } = useFit()
  const { isInCart, isOwned, toggleCart } = useCart()

  function toggle(course) {
    const missing = isInCart(course.id) ? [] : missingPrereqs(course, user.value).filter((c) => !isInCart(c.id))
    if (missing.length) pending.value = course
    else toggleCart(course.id)
  }

  return { pending, toggle, isInCart, isOwned }
}
