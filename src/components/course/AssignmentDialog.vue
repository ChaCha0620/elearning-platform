<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useDialog } from '../../composables/useDialog.js'
import { useToast } from '../../composables/useToast.js'
import { useAuthStore } from '../../stores/auth.js'
import { useLearningStore } from '../../stores/learning.js'
import { readDraft, saveDraft } from '../../utils/draft.js'
import { formatDate } from '../../utils/format.js'

const props = defineProps({
  courseId: { type: Number, required: true },
  module: { type: Object, required: true }
})
const emit = defineEmits(['close'])
const learning = useLearningStore()
const { toast } = useToast()

const saved = computed(() => props.module.submission)

/* 還沒繳交的內容先暫存，不小心關掉視窗也不用重寫 */
const draftKey = `xyd-work-${useAuthStore().userId}-${props.courseId}-${props.module.index}`
const draft = readDraft(draftKey)
const form = reactive({ text: saved.value?.text || '', link: saved.value?.link || '', ...(draft && JSON.parse(draft)) })
watch(form, (v) => saveDraft(draftKey, JSON.stringify(v)))

const error = ref('')
const root = ref(null)
useDialog(root, () => emit('close'))

const checklist = ['能說明你解決了什麼問題', '附上可以打開的成果連結', '寫下一個遇到的困難與解法']

function submit() {
  const link = form.link.trim()
  if (link && !/^https?:\/\/\S+\.\S+/.test(link)) return (error.value = '連結需以 http:// 或 https:// 開頭')
  if (form.text.trim().length < 20) return (error.value = '說明至少需要 20 個字')
  learning.submitAssignment(props.courseId, props.module.index, form)
  saveDraft(draftKey, '')
  toast('作業已繳交')
  emit('close')
}
function withdraw() {
  learning.withdrawAssignment(props.courseId, props.module.index)
  saveDraft(draftKey, '')
  toast('已撤回作業')
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm" @mousedown.self="emit('close')">
      <form ref="root" role="dialog" aria-modal="true" :aria-label="module.assignment" novalidate class="m-auto w-full max-w-[540px] rounded-2xl bg-white p-6 shadow-2xl outline-none" @submit.prevent="submit">
        <h2 class="text-[18px] font-bold text-[#111]">{{ module.assignment }}</h2>
        <p class="mt-1 text-[13px] text-[#666]">單元 {{ module.index }}：{{ module.title }}<template v-if="saved"> · 已於 {{ formatDate(saved.submittedAt) }} 繳交</template></p>
        <ul class="mt-4 rounded-xl bg-[#F8F9FA] p-4 text-[13px] leading-6 text-[#444]">
          <li v-for="c in checklist" :key="c"><i class="fa-regular fa-square-check mr-2 text-[#3672B5]"></i>{{ c }}</li>
        </ul>
        <label class="mt-4 block text-[13px] font-medium text-[#555]">作業說明
          <textarea v-model="form.text" data-autofocus rows="5" maxlength="2000" class="field mt-1.5" placeholder="做了什麼、怎麼做、學到什麼"></textarea>
        </label>
        <label class="mt-3 block text-[13px] font-medium text-[#555]">成果連結（選填）
          <input v-model="form.link" type="url" class="field mt-1.5" placeholder="https://github.com/…" />
        </label>
        <p v-if="draft" class="mt-3 text-[12px] text-[#666]">已帶回上次還沒繳交的內容</p>
        <p v-if="error" role="alert" class="mt-3 text-[13px] font-medium text-[#C0392B]">{{ error }}</p>
        <div class="mt-5 flex gap-3">
          <button v-if="saved" type="button" class="btn btn-ghost !text-[#C0392B]" @click="withdraw">撤回</button>
          <button type="button" class="btn btn-ghost ml-auto" @click="emit('close')">取消</button>
          <button class="btn">{{ saved ? '更新作業' : '繳交作業' }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
