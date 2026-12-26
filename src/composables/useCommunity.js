import { computed, watch } from 'vue'
import { features } from '../utils/features.js'
import { useCommunityStore } from '../stores/community.js'
import { useAuth } from './useAuth.js'
import { useLogin } from './useLogin.js'

/** 某一門課的討論與評價；courseId 是取值函式 */
export function useCommunity(courseId) {
  const community = useCommunityStore()
  const { isLoggedIn, isDemo, cloudId } = useAuth()
  const { openLogin } = useLogin()
  watch([courseId, cloudId], () => community.load(courseId()), { immediate: true })

  /** 大家共用的討論區要用自己的帳號發言，示範帳號只能看 */
  const demoOnly = computed(() => features.accounts && isDemo.value)
  /** 可以發言就直接做；還不行就先登入或註冊，再接著做 */
  function speak(action, message) {
    if (isLoggedIn.value && !demoOnly.value) return action()
    openLogin({ message: demoOnly.value ? '示範帳號只能看，註冊自己的帳號就能參與討論' : message, mode: demoOnly.value ? 'register' : 'login', onSuccess: action })
  }

  return {
    community, demoOnly, speak,
    questions: computed(() => community.questionsFor(courseId())),
    reviews: computed(() => community.reviewsFor(courseId())),
    /** 這一份是大家共用的，還是只在這個瀏覽器 */
    shared: features.accounts
  }
}
