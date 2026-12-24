import { ref } from 'vue'

/** 全站共用一個「選課條件」視窗（掛在 App.vue）；domain 是從某個領域打開時預先勾選的方向 */
const prefsRequest = ref(null)

export function usePrefsDialog() {
  return {
    prefsRequest,
    openPrefs: ({ domain = null } = {}) => { prefsRequest.value = { domain } },
    closePrefs: () => { prefsRequest.value = null }
  }
}
