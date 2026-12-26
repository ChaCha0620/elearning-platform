<script setup>
import { ref } from 'vue'
import { focusOn } from '../../utils/focus.js'

/** AI 寫的內容一定標出來，並說明依據；沒寫成時說原因，可以再試 */
const props = defineProps({
  /* useAiText() 回傳的物件 */
  ai: { type: Object, required: true },
  basis: { type: String, required: true }
})

/* 次數用完時再按也沒有用，只說什麼時候可以再來 */
const canRetry = () => !['too_many', 'ai_quota'].includes(props.ai.error.code)

/* 按鈕會不見，焦點先接到這裡，寫好時就會唸出來 */
const root = ref(null)
function retry() {
  props.ai.write()
  focusOn(root.value)
}
</script>

<template>
  <div v-if="ai.on" ref="root" role="status" class="text-[14px] leading-[1.6] text-mute">
    <span v-if="ai.status === 'writing'" class="sr-only">AI 正在寫說明</span>
    <p v-else-if="ai.status === 'done'" class="flex items-start gap-1.5"><AppIcon name="sparkle-fill" class="mt-[3px] shrink-0 text-[15px] text-brand" />由 AI 撰寫，{{ basis }}</p>
    <p v-else-if="ai.status === 'failed'" class="flex flex-wrap items-center gap-x-3"><span>{{ ai.error.message }}</span><button v-if="canRetry()" type="button" class="dot-link" @click="retry">請 AI 再寫一次</button></p>
  </div>
</template>
