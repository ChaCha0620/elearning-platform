import { storeToRefs } from 'pinia'
import { useCartStore } from '../stores/cart.js'
import { useLearningStore } from '../stores/learning.js'

export function useCart() {
  const store = useCartStore()
  const learning = useLearningStore()
  const { cartCount, cartIds, cartCourses, totals } = storeToRefs(store)

  return {
    cartCount,
    cartIds,
    cartCourses,
    totals,
    addToCart: store.addToCart,
    removeFromCart: store.removeFromCart,
    toggleCart: store.toggleCart,
    clearCart: store.clearCart,
    isInCart: (id) => cartIds.value.has(id),
    isOwned: (id) => learning.isOwned(id)
  }
}
