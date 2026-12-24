import { onBeforeUnmount, onMounted, ref } from 'vue'

/** 捲到畫面內才播放進場動畫；root 綁在區塊的最外層 */
export function useReveal() {
  const root = ref(null)
  const visible = ref(false)
  let observer = null

  onMounted(() => {
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      visible.value = true
      observer.disconnect()
    }, { threshold: 0.15 })
    observer.observe(root.value)
  })
  onBeforeUnmount(() => observer?.disconnect())

  return { root, visible }
}
