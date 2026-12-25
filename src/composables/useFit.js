import { computed } from 'vue'
import { useCartStore } from '../stores/cart.js'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { fitOf, hasPrefs, prereqStatus, rankByFit } from '../utils/fit.js'
import { getPathDimensions } from '../utils/skillAnalysis.js'

/** 把目前使用者的條件、已購課程與能力分數接上適配度計算 */
export function useFit() {
  const profile = useProfileStore()
  const learning = useLearningStore()
  const cart = useCartStore()

  const user = computed(() => {
    const completedIds = learning.enrolledCourses.filter((c) => c.status === 'completed').map((c) => c.id)
    const base = { prefs: profile.prefs, known: profile.known, selfSkills: profile.selfSkills, ownedIds: learning.enrolledIds, completedIds }
    const cache = {}
    return { ...base, dimensionsOf: (path) => (cache[path] ??= getPathDimensions(path, learning.enrolledCourses, base)) }
  })

  /* 還沒學過、但已經一起放進購物車的先修課，狀態是 cart，不再當成缺少 */
  const prereqs = (course) => prereqStatus(course, user.value).map((p) => (p.status === 'missing' && cart.cartIds.has(p.course.id) ? { ...p, status: 'cart' } : p))

  return {
    user,
    hasPrefs: computed(() => hasPrefs(profile.prefs)),
    /** 已擁有或已經會的課不需要分數 */
    fit: (course) => (learning.isOwned(course.id) || profile.isKnown(course.id) ? null : fitOf(course, user.value)),
    rank: (list) => rankByFit(list, user.value),
    prereqs,
    /** 先修用一句話說完 { text, warn }；知道使用者的條件時，才說得出「還缺」哪一門 */
    prereqNote(course) {
      const list = prereqs(course)
      if (!list.length) return { text: '不需要，可以直接開始' }
      const missing = list.filter((p) => p.status === 'missing')
      if (!missing.length) return { text: list.some((p) => p.status === 'cart') ? '已經一起放進購物車' : '你都具備了' }
      const names = missing[0].course.title + (missing.length > 1 ? ` 等 ${missing.length} 門` : '')
      return hasPrefs(profile.prefs) ? { text: `還缺 ${names}`, warn: true } : { text: names }
    }
  }
}
