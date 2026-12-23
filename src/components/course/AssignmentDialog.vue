<script setup>
import { computed, reactive, ref } from 'vue'
import { useDialog } from '../../composables/useDialog.js'
import { useToast } from '../../composables/useToast.js'
import { useLearningStore } from '../../stores/learning.js'
import { formatDate } from '../../utils/format.js'

const props = defineProps({
  courseId: { type: Number, required: true },
  module: { type: Object, required: true }
})
const emit = defineEmits(['close'])
const learning = useLearningStore()
const { toast } = useToast()

const saved = computed(() => props.module.submission)
const form = reactive({ text: saved.value?.text || '', link: saved.value?.link || '' })
const error = ref('')
const root = ref(null)
useDialog(root, () => emit('close'))

const checklist = ['能說明你解決了什麼問題', '附上可以打開的成果連結', '寫下一個遇到的困難與解法']

function submit() {
  const link = form.link.trim()
  if (link && !/^https?:\/\/\S+\.\S+/.test(link)) return (error.value = '連結需以 http:// 或 https:// 開頭')
  if (form.text.trim().length < 20) return (error.value = '說明至少需要 20 個字')
  learning.submitAssignment(props.courseId, props.module.index, form)
  toast('作業已繳交')
  emit('close')
}
function withdraw() {
  learning.withdrawAssignment(props.courseId, props.module.index)
  toast('已撤回作業')
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div class="overlay z-[100]" @mousedown.self="emit('close')">
      <form ref="root" role="dialog" aria-modal="true" :aria-label="module.assignment" novalidate class="dialog max-w-[560px] p-6 md:p-7" @submit.prevent="submit">
        <h2 class="text-h3">{{ module.assignment }}</h2>
        <p class="mt-1 text-ui text-ink-2">單元 {{ module.index }}：{{ module.title }}<template v-if="saved">・已於 {{ formatDate(saved.submittedAt) }} 繳交</template></p>
        <ul class="mt-4 list-disc space-y-1 rounded-lg bg-paper py-4 pl-9 pr-4 text-ink-2">
          <li v-for="c in checklist" :key="c">{{ c }}</li>
        </ul>
        <label class="mt-4 block text-ui font-bold">作業說明
          <textarea data-autofocus v-model="form.text" rows="5" maxlength="2000" class="field mt-1.5 font-normal" placeholder="做了什麼、怎麼做、學到什麼"></textarea>
        </label>
        <label class="mt-3 block text-ui font-bold">成果連結（選填）
          <input v-model="form.link" type="url" class="field mt-1.5 font-normal" placeholder="https://github.com/…" />
        </label>
        <p v-if="error" role="alert" class="mt-3 text-ui font-medium text-bad">{{ error }}</p>
        <div class="mt-5 flex gap-3">
          <button v-if="saved" type="button" class="btn btn-ghost !text-bad" @click="withdraw">撤回</button>
          <button type="button" class="btn btn-ghost ml-auto" @click="emit('close')">取消</button>
          <button class="btn">{{ saved ? '更新作業' : '繳交作業' }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
