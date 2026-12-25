import { storeToRefs } from 'pinia'
import { getCourse } from '../data/courses.js'
import { useCartStore } from '../stores/cart.js'
import { useLearningStore } from '../stores/learning.js'
import { useToast } from './useToast.js'

export function useCart() {
  const store = useCartStore()
  const learning = useLearningStore()
  const { cartCount, cartIds, cartCourses, totals } = storeToRefs(store)
  const { toast } = useToast()

  /* 在清單裡按到移除，項目馬上消失，所以留一步可以復原 */
  function remove(id) {
    store.removeFromCart(id)
    toast(`已移除「${getCourse(id).title}」`, { action: '復原', onAction: () => store.addToCart(id) })
  }

  return {
    cartCount,
    cartIds,
    cartCourses,
    totals,
    addToCart: store.addToCart,
    removeFromCart: remove,
    toggleCart: store.toggleCart,
    clearCart: store.clearCart,
    isInCart: (id) => cartIds.value.has(id),
    isOwned: (id) => learning.isOwned(id)
  }
}
