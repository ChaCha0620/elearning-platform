<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import NoteItem from '../common/NoteItem.vue'
import QuestionPanel from '../common/QuestionPanel.vue'
import { useToast } from '../../composables/useToast.js'
import { formatDuration } from '../../data/curriculum.js'
import { getHandout } from '../../data/lessonHandouts.js'
import { useAuthStore } from '../../stores/auth.js'
import { useCommunityStore } from '../../stores/community.js'
import { NOTE_MAX, useNotesStore } from '../../stores/notes.js'
import { downloadFile } from '../../utils/format.js'
import { getCourseFiles } from '../../utils/courseFiles.js'
import { readDraft, saveDraft } from '../../utils/draft.js'
import { scrollWay } from '../../utils/motion.js'

const props = defineProps({
  course: { type: Object, required: true },
  modules: { type: Array, required: true },
  lesson: { type: Object, required: true },
  owned: { type: Boolean, default: false },
  /** 目前播放秒數 */
  currentTime: { type: Number, default: 0 }
})
const emit = defineEmits(['jump'])
const store = useNotesStore()
const community = useCommunityStore()
const { toast } = useToast()

const root = ref(null)
const active = ref('notes')
const courseNotes = computed(() => store.forCourse(props.course.id))
const notes = computed(() => courseNotes.value.filter((n) => n.lessonNo === props.lesson.no))
const handout = computed(() => getHandout(props.course.id, props.lesson.no))
const files = computed(() => getCourseFiles({ course: props.course, modules: props.modules, lesson: props.lesson, notes: courseNotes.value, owned: props.owned }))
const tabs = computed(() => [
  { value: 'notes', icon: 'notebook', label: '課堂筆記', count: notes.value.length },
  { value: 'qa', icon: 'chats-circle', label: '討論', more: 'Q&A', count: community.questionsFor(props.course.id).length },
  { value: 'files', icon: 'paperclip', label: '本章附件', count: files.value.length }
])

/* 還沒儲存的字暫存在這個分頁，重新整理或不小心離開都還在 */
const draftKey = `xyd-note-${useAuthStore().userId}-${props.course.id}`
const draft = ref(readDraft(draftKey))
watch(draft, (v) => saveDraft(draftKey, v))

/* 時間點取開始輸入（或按下播放器筆記鈕）的那一刻，打字期間影片繼續播也不會跑掉 */
const stamp = ref(null)
const noteTime = computed(() => stamp.value ?? props.currentTime)
function onInput() {
  if (!draft.value) stamp.value = null
  else if (stamp.value === null) stamp.value = props.currentTime
}
function addNote() {
  if (!store.add({ courseId: props.course.id, lessonNo: props.lesson.no, seconds: noteTime.value, text: draft.value })) return
  draft.value = ''
  stamp.value = null
  toast('筆記已儲存')
}

async function showForm(tab) {
  active.value = tab
  await nextTick()
  const input = root.value.querySelector('textarea')
  input.focus({ preventScroll: true })
  input.scrollIntoView({ behavior: scrollWay(), block: 'center' })
}
const question = ref('')
defineExpose({
  writeNote(seconds) {
    stamp.value = seconds
    showForm('notes')
  },
  report(seconds) {
    question.value = `【回報問題】${props.lesson.label} 的 ${formatDuration(seconds)}：`
    showForm('qa')
  }
})

function download(file) {
  downloadFile(`${props.course.title.replace(/[\\/:*?"<>|]/g, '-')}-${file.name}`, file.content)
  toast(`已下載 ${file.name}`)
}
</script>

<template>
  <section ref="root" aria-label="學習工具" class="panel">
    <div role="tablist" aria-label="學習工具" class="flex gap-1 rounded-[18px] bg-sunken p-1">
      <button v-for="t in tabs" :key="t.value" type="button" role="tab" :aria-selected="active === t.value"
        class="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[14px] px-2 font-display text-[15px] transition-all duration-200 max-sm:text-[14px]" :class="active === t.value ? 'bg-white text-ink shadow-sm' : 'text-body hover:text-ink'" @click="active = t.value">
        <AppIcon :name="t.icon" class="text-[19px] max-sm:hidden" :class="active === t.value && 'text-brand'" /><span class="whitespace-nowrap">{{ t.label }}<span v-if="t.more" class="max-sm:hidden">{{ t.more }}</span></span><span v-if="t.count" class="rounded-full bg-brand-soft px-2 py-1 text-[13px] leading-none text-brand-deep">{{ t.count }}</span>
      </button>
    </div>

    <!-- 課堂筆記 -->
    <div v-if="active === 'notes'" role="tabpanel" class="mt-5 grid gap-4 *:min-w-0">
      <form v-if="owned" @submit.prevent="addNote">
        <textarea v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="輸入筆記" placeholder="記下這個章節的重點，或按播放器筆記按鈕新增時間軸筆記…" class="field"
          @input="onInput" @keydown.ctrl.enter="addNote" @keydown.meta.enter="addNote"></textarea>
        <div class="mt-2.5 flex items-center justify-between gap-3">
          <span class="text-[14px] text-body">記在 <b class="rounded-lg bg-brand-soft px-2 py-1 font-semibold tabular-nums text-brand-deep">{{ formatDuration(noteTime) }}</b><span class="ml-2 text-mute max-sm:hidden">⌘ / Ctrl + Enter 快速儲存</span></span>
          <button class="btn btn-primary btn-sm" :disabled="!draft.trim()">儲存筆記</button>
        </div>
      </form>
      <p v-else class="rounded-[18px] bg-page px-5 py-4 text-[15px] text-body">加入課程後，就能在任何時間點記筆記。</p>

      <TransitionGroup name="list" tag="div" class="relative grid gap-2.5">
        <NoteItem v-for="n in notes" :key="n.id" :note="n" in-player @jump="emit('jump', $event)" />
      </TransitionGroup>
      <p v-if="owned && !notes.length" class="py-3 text-center text-[15px] text-mute">這一章還沒有筆記，開始記錄吧！</p>
    </div>

    <!-- 討論Q&A -->
    <div v-else-if="active === 'qa'" role="tabpanel" class="mt-5">
      <QuestionPanel v-model:prefill="question" :course-id="course.id" :lesson-no="lesson.no" :can-ask="owned" />
    </div>

    <!-- 本章附件 -->
    <div v-else role="tabpanel" class="mt-5 grid gap-4 *:min-w-0">
      <section v-if="handout" class="rounded-[20px] bg-page p-5 md:p-6">
        <h3 class="text-[18px] text-ink">{{ lesson.label }} 講義重點</h3>
        <ul class="mt-3.5 grid gap-2.5 text-[16px] leading-[1.65] text-ink">
          <li v-for="p in handout.points" :key="p" class="flex gap-3"><span class="mt-[9px] size-2 shrink-0 rounded-full bg-brand"></span>{{ p }}</li>
        </ul>
        <pre v-if="handout.code" class="mt-5 overflow-x-auto rounded-[18px] bg-navy-deep p-5 text-[14px] leading-[1.65] text-[#DCE7F3]"><code>{{ handout.code }}</code></pre>
        <p class="mt-5 flex items-start gap-3 rounded-[18px] bg-warn-soft px-5 py-4 text-[15px] leading-[1.65] text-ink"><AppIcon name="pencil-ruler-duotone" class="text-[24px] text-warn" /><span><b class="font-display font-normal">換你試：</b>{{ handout.practice }}</span></p>
      </section>
      <p v-else class="rounded-[18px] bg-page px-5 py-4 text-[15px] text-body">這一章沒有講義，下面是整門課共用的檔案。</p>
      <ul class="grid gap-2.5">
        <li v-for="f in files" :key="f.name" class="flex items-center gap-4 rounded-[18px] border-2 border-line px-4 py-3 transition-colors duration-150 hover:border-line-strong">
          <AppIcon :name="f.icon" class="text-[28px] text-brand" />
          <span class="min-w-0 flex-1"><b class="block font-semibold text-[15px] text-ink">{{ f.name }}</b><span class="text-[14px] text-mute">{{ f.desc }}・{{ f.size }}</span></span>
          <button type="button" class="btn btn-ghost btn-sm" :aria-label="`下載 ${f.name}`" @click="download(f)"><AppIcon name="download-simple" class="max-sm:mx-0" /><span class="max-sm:hidden">下載</span></button>
        </li>
      </ul>
    </div>
  </section>
</template>
