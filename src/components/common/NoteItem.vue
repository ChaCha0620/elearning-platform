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
  color: { type: String, default: '#28598F' }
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
  <div class="group relative" :class="card ? 'rounded-[20px] bg-white py-4 pl-4 pr-3 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md md:pl-5' : 'rounded-[16px] bg-page py-2.5 pl-3 pr-2 transition-colors duration-200 hover:bg-sunken'">
    <form v-if="editing" @submit.prevent="save" @keydown.esc.stop="editing = false">
      <textarea ref="input" v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="編輯筆記" class="field" @keydown.ctrl.enter="save" @keydown.meta.enter="save"></textarea>
      <div class="mt-2 flex justify-end gap-2">
        <button type="button" class="btn btn-ghost btn-sm" @click="editing = false">取消</button>
        <button class="btn btn-primary btn-sm" :disabled="!draft.trim()">儲存</button>
      </div>
    </form>
    <div v-else class="flex items-start gap-2">
      <!-- 手機：時間和按鈕同一行，文字獨佔下面整行 -->
      <button type="button" class="flex min-w-0 flex-1 items-start gap-2.5 py-0.5 text-left max-sm:flex-col max-sm:gap-2" :title="`跳到 ${formatDuration(note.seconds)}`" @click="jump">
        <span class="mt-px inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold leading-none tabular-nums text-white" :style="{ backgroundColor: color }"><AppIcon v-if="card" name="play-fill" class="text-[10px]" />{{ formatDuration(note.seconds) }}</span>
        <span class="min-w-0">
          <span class="block whitespace-pre-line break-words text-[15px] leading-[1.6] text-ink">{{ note.text }}</span>
          <span v-if="caption" class="mt-0.5 block text-[13px] text-mute">{{ caption }}</span>
        </span>
      </button>
      <!-- 滑鼠移上來才出現；觸控裝置沒有滑鼠，所以一直顯示 -->
      <span class="flex shrink-0 rounded-xl bg-white text-[16px] text-mute shadow-sm transition-opacity max-sm:absolute max-sm:right-2 max-sm:top-1.5 max-sm:shadow-none focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:absolute [@media(hover:hover)]:top-1 [@media(hover:hover)]:opacity-0" :class="card ? '[@media(hover:hover)]:right-9' : '[@media(hover:hover)]:right-1'">
        <button type="button" aria-label="編輯筆記" class="grid size-9 place-items-center rounded hover:text-brand" @click="edit"><AppIcon name="pencil-simple" /></button>
        <button type="button" aria-label="刪除筆記" class="grid size-9 place-items-center rounded hover:text-bad" @click="remove"><AppIcon name="trash-simple" /></button>
      </span>
      <AppIcon v-if="card" name="caret-right" class="mt-1.5 text-[14px] text-mute max-sm:hidden!" />
    </div>
  </div>
</template>
