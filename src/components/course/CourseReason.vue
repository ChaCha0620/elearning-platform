<script setup>
import { nextTick, ref } from 'vue'
import AiNote from '../common/AiNote.vue'
import AiWriting from '../common/AiWriting.vue'
import { useAiText } from '../../composables/useAiText.js'
import { useFit } from '../../composables/useFit.js'
import { useLearningStore } from '../../stores/learning.js'
import { userPayload } from '../../utils/aiPayload.js'
import { focusOn } from '../../utils/focus.js'
import { keepUnits } from '../../utils/format.js'

/** 分數與依據由規則決定；想聽白話的說明，再請 AI 寫為什麼推薦（或先不建議）與怎麼上最有效。有選課條件時才放 */
const props = defineProps({ course: { type: Object, required: true } })
const learning = useLearningStore()
const { user } = useFit()

const ai = useAiText('course', () => ({ id: props.course.id, user: userPayload(user.value, learning.enrolledCourses) }))

/* 按鈕換成文字後，焦點接到文字上 */
const said = ref(null)
async function explain() {
  ai.write()
  await nextTick()
  focusOn(said.value)
}
</script>

<template>
  <div v-if="ai.on">
    <button v-if="ai.status === 'idle'" type="button" class="btn btn-soft" @click="explain"><AppIcon name="sparkle-fill" />請 AI 說明原因和上課建議</button>
    <div v-else ref="said" tabindex="-1" class="rounded-[20px] bg-brand-soft p-5 outline-none md:p-6">
      <AiWriting v-if="ai.status === 'writing'" :message="['AI 正在對照', '你的條件和這門課']" />
      <div v-else-if="ai.text" class="grid gap-3 text-[16px] leading-[1.8] text-ink">
        <p>{{ keepUnits(ai.text.why) }}</p>
        <p><b class="font-semibold">給你的建議：</b>{{ keepUnits(ai.text.tip) }}</p>
      </div>
      <AiNote :ai="ai" basis="依規則算出的適配度與每一項依據" :class="ai.text && 'mt-3'" />
    </div>
  </div>
</template>
