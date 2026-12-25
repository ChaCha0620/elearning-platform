<script setup>
import { ref } from 'vue'
import { useDialog } from '../../composables/useDialog.js'

/**
 * 所有視窗共用的外框：深色背景、白色圓角卡片、右上角關閉鈕，鍵盤與焦點由 useDialog 處理。
 * 內容比畫面高時整張卡片跟著捲；頁首頁尾要固定、只捲中間的，加上 fixed。
 */
defineOptions({ inheritAttrs: false })
defineProps({
  /** 標題元素的 id；畫面上沒有標題時改用 label */
  labelledby: { type: String, default: undefined },
  label: { type: String, default: undefined },
  width: { type: String, default: 'max-w-[480px]' },
  /** 疊在第幾層（z-index） */
  layer: { type: Number, default: 60 },
  alert: { type: Boolean, default: false },
  fixed: { type: Boolean, default: false },
  /** 點到外面不關 */
  stay: { type: Boolean, default: false },
  closable: { type: Boolean, default: true },
  tag: { type: String, default: 'div' }
})
const emit = defineEmits(['close'])
const el = ref(null)
useDialog(el, () => emit('close'))
defineExpose({ el })
</script>

<template>
  <div class="fixed inset-0 flex justify-center overflow-y-auto bg-navy-deep/55 p-3 backdrop-blur-[3px] sm:p-5" :style="{ zIndex: layer }" @mousedown.self="!stay && emit('close')">
    <component :is="tag" ref="el" v-bind="$attrs" :role="alert ? 'alertdialog' : 'dialog'" aria-modal="true" :aria-labelledby="labelledby" :aria-label="label"
      class="relative m-auto w-full rounded-[28px] bg-white shadow-xl outline-none" :class="[width, fixed && 'flex max-h-[calc(100dvh-24px)] flex-col overflow-hidden']">
      <button v-if="closable" type="button" aria-label="關閉" class="icon-btn absolute right-4 top-4 z-10" @click="emit('close')"><AppIcon name="x" /></button>
      <slot />
    </component>
  </div>
</template>
