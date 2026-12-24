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
  caption: { type: String, default: '' },
  /** 筆記總覽用白色卡片，時間標籤跟著課程的顏色 */
  card: { type: Boolean, default: false },
  color: { type: String, default: '#1B3A5C' }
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
  <div class="group relative" :class="card ? 'rounded-[12px] border border-[#E5E7EB] bg-white py-3.5 pl-4 pr-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm md:pl-5' : 'rounded-[10px] border-l-[3px] border-[#1B3A5C] bg-[#F9FAFB] py-[9px] pl-3 pr-2 transition-colors duration-200 hover:bg-[#F3F5F7]'">
    <form v-if="editing" @submit.prevent="save" @keydown.esc.stop="editing = false">
      <textarea ref="input" v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="編輯筆記" class="field" @keydown.ctrl.enter="save" @keydown.meta.enter="save"></textarea>
      <div class="mt-2 flex justify-end gap-2">
        <button type="button" class="btn btn-ghost !py-1.5" @click="editing = false">取消</button>
        <button class="btn !py-1.5" :disabled="!draft.trim()">儲存</button>
      </div>
    </form>
    <div v-else class="flex items-start gap-2">
      <button type="button" class="flex min-w-0 flex-1 items-start gap-[10px] py-0.5 text-left" :title="`跳到 ${formatDuration(note.seconds)}`" @click="jump">
        <span class="mt-px shrink-0 rounded-[5px] px-[7px] py-[2px] font-mono text-[11px] font-bold tracking-[0.2px] text-white" :style="{ backgroundColor: color }">{{ formatDuration(note.seconds) }}</span>
        <span class="min-w-0">
          <span class="block whitespace-pre-line break-words text-[13px] leading-5 text-[#222]">{{ note.text }}</span>
          <span v-if="caption" class="mt-0.5 block text-[12px] text-[#666]">{{ caption }}</span>
          <span v-if="card" class="mt-0.5 block text-[12px] text-[#6E6E6E]">點擊跳轉到影片對應時間</span>
        </span>
      </button>
      <!-- 滑鼠移上來才出現；觸控裝置沒有滑鼠，所以一直顯示 -->
      <span class="flex shrink-0 rounded-lg bg-[#F3F5F7] text-[12px] text-[#666] transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:absolute [@media(hover:hover)]:top-1 [@media(hover:hover)]:opacity-0" :class="card ? '[@media(hover:hover)]:right-9' : '[@media(hover:hover)]:right-1'">
        <button type="button" aria-label="編輯筆記" class="grid size-9 place-items-center rounded hover:bg-[#E9EDF2] hover:text-[#1B3A5C]" @click="edit"><i class="fa-solid fa-pen"></i></button>
        <button type="button" aria-label="刪除筆記" class="grid size-9 place-items-center rounded hover:bg-[#FEE2E2] hover:text-[#C0392B]" @click="remove"><i class="fa-solid fa-trash"></i></button>
      </span>
      <i v-if="card" class="fa-solid fa-chevron-right mt-1.5 text-[13px] text-[#6E6E6E] max-sm:!hidden"></i>
    </div>
  </div>
</template>
