<script setup>
import { nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from '../../composables/useToast.js'
import { formatDuration } from '../../data/curriculum.js'
import { NOTE_MAX, useNotesStore } from '../../stores/notes.js'

const props = defineProps({
  note: { type: Object, required: true },
  /** 播放頁自己處理跳轉，不必換頁 */
  inPlayer: { type: Boolean, default: false },
  caption: { type: String, default: '' }
})
const emit = defineEmits(['jump'])
const router = useRouter()
const store = useNotesStore()
const { toast } = useToast()

const editing = ref(false)
const draft = ref('')
const input = ref(null)

function edit() {
  draft.value = props.note.text
  editing.value = true
  nextTick(() => input.value.focus())
}
function save() {
  if (!draft.value.trim()) return
  store.update(props.note.id, draft.value)
  editing.value = false
  toast('筆記已更新')
}
function remove() {
  const removed = store.remove(props.note.id)
  toast('筆記已刪除', { action: '復原', onAction: () => store.restore(removed) })
}
function jump() {
  if (props.inPlayer) return emit('jump', props.note)
  const { courseId, lessonNo, seconds } = props.note
  router.push({ name: 'coursePlayer', params: { id: courseId }, query: { lesson: lessonNo, t: seconds } })
}
</script>

<template>
  <div class="rounded-[10px] bg-[#F8F9FB] px-4 py-3">
    <form v-if="editing" @submit.prevent="save" @keydown.esc="editing = false">
      <textarea ref="input" v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="編輯筆記" class="field" @keydown.ctrl.enter="save" @keydown.meta.enter="save"></textarea>
      <div class="mt-2 flex justify-end gap-2">
        <button type="button" class="btn btn-ghost !py-1.5" @click="editing = false">取消</button>
        <button class="btn !py-1.5" :disabled="!draft.trim()">儲存</button>
      </div>
    </form>
    <div v-else class="flex items-start gap-3">
      <button class="flex min-w-0 flex-1 items-start gap-3 text-left" :aria-label="`跳到 ${formatDuration(note.seconds)}：${note.text}`" @click="jump">
        <span class="mt-0.5 shrink-0 rounded-md bg-[#1B3A5C] px-2 py-[2px] font-mono text-[11px] font-semibold text-white">{{ formatDuration(note.seconds) }}</span>
        <span class="min-w-0">
          <span class="block whitespace-pre-line break-words text-[13px] leading-5 text-[#222]">{{ note.text }}</span>
          <span v-if="caption" class="mt-0.5 block text-[11px] text-[#666]">{{ caption }}</span>
        </span>
      </button>
      <span class="flex shrink-0 text-[12px] text-[#5F6673]">
        <button aria-label="編輯筆記" class="grid size-7 place-items-center rounded hover:bg-[#E9EDF2] hover:text-[#1B3A5C]" @click="edit"><i class="fa-solid fa-pen"></i></button>
        <button aria-label="刪除筆記" class="grid size-7 place-items-center rounded hover:bg-[#FEE2E2] hover:text-[#C0392B]" @click="remove"><i class="fa-solid fa-trash"></i></button>
      </span>
    </div>
  </div>
</template>
