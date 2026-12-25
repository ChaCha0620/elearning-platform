import { ref } from 'vue'
import { useToast } from './useToast.js'

/** 全站共用一個「並排比較」視窗（掛在 App.vue）；沒有指定課程時，比較的是收藏的課 */
const compareRequest = ref(null)

export const useCompare = () => ({
  compareRequest,
  openCompare: ({ title = '收藏的課程', ids = null } = {}) => {
    useToast().dismissGroup('favorite') // 已經打開了，「並排比較」的提示就不用留著
    compareRequest.value = { title, ids }
  },
  closeCompare: () => { compareRequest.value = null }
})
