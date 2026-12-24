import { computed } from 'vue'
import { getDomain } from '../data/domains.js'
import { pathSkills } from '../data/skills.js'
import { useProfileStore } from '../stores/profile.js'
import { isQuizComplete, rankCareers } from '../utils/careerQuiz.js'
import { hasPrefs } from '../utils/fit.js'
import { getPathMastery } from '../utils/skillAnalysis.js'
import { useFit } from './useFit.js'

/** 使用者目前的方向：選課條件 → 測驗選定的結果 → 都沒有時，看哪個領域的能力最高 */
export function useDirection() {
  const profile = useProfileStore()
  const { user } = useFit()

  const chosen = computed(() => {
    const { prefs, quiz } = profile
    if (hasPrefs(prefs) && prefs.domains?.length) return prefs.domains[0]
    if (!isQuizComplete(quiz?.answers)) return null
    const ranked = rankCareers(quiz.answers).map((c) => c.key)
    return ranked.includes(quiz.picked) ? quiz.picked : ranked[0]
  })
  const strongest = computed(() => {
    const scored = Object.keys(pathSkills).map((key) => ({ key, score: getPathMastery(user.value.dimensionsOf(key)) }))
    return scored.sort((a, b) => b.score - a.score)[0]
  })

  return {
    /** 使用者自己決定過方向 */
    decided: computed(() => Boolean(chosen.value)),
    path: computed(() => chosen.value || strongest.value.key),
    domain: computed(() => getDomain(chosen.value || strongest.value.key))
  }
}
