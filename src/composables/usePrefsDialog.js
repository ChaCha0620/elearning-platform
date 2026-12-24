import { ref } from 'vue'
import { useProfileStore } from '../stores/profile.js'
import { useToast } from './useToast.js'

/** 全站共用一個「選課條件」視窗（掛在 App.vue）；domain 是從某個領域打開時預先勾選的方向 */
const prefsRequest = ref(null)

export function usePrefsDialog() {
  const { toast } = useToast()
  return {
    prefsRequest,
    openPrefs: ({ domain = null } = {}) => { prefsRequest.value = { domain } },
    closePrefs: () => { prefsRequest.value = null },
    clearPrefs() {
      const undo = useProfileStore().clearPrefs()
      prefsRequest.value = null
      toast('已清除選課條件', { action: '復原', onAction: undo })
    }
  }
}
