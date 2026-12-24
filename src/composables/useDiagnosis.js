import { ref } from 'vue'
import { useLearningStore } from '../stores/learning.js'
import { useProfileStore } from '../stores/profile.js'
import { toStartingPoints } from '../utils/skillAnalysis.js'

/** 全站共用一個「程度測驗」視窗（掛在 App.vue）；onDone 會拿到測出來的程度 */
const levelTest = ref(null)

export function useDiagnosis() {
  const profile = useProfileStore()
  const learning = useLearningStore()

  /**
   * 把診斷或測驗的結果存進選課條件。測出來的是「現在」的分數，先扣掉上過的課已經給的部分再存；
   * 沒問到每週時間的題組，沿用之前填的時數。
   */
  function saveDiagnosis({ prefs, known, selfSkills, assume, path, level }) {
    const scores = toStartingPoints(selfSkills, learning.enrolledCourses)
    if (prefs) profile.applyDiagnosis({ prefs: { ...prefs, hours: prefs.hours ?? profile.prefs?.hours }, known, assume, selfSkills: scores })
    else profile.rateDomain(path, level, scores, 'test')
  }

  return {
    levelTest,
    openLevelTest: (path, onDone) => { levelTest.value = { path, onDone } },
    closeLevelTest: () => { levelTest.value = null },
    saveDiagnosis
  }
}
