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
  { value: 'notes', label: '課堂筆記', count: notes.value.length },
  { value: 'qa', label: '討論Q&A', count: community.questionsFor(props.course.id).length },
  { value: 'files', label: '本章附件', count: files.value.length }
])

/* 還沒儲存的字暫存在這個分頁，重新整理或不小心離開都還在 */
const draftKey = `xyd-note-${useAuthStore().userId}-${props.course.id}`
const draft = ref(sessionStorage.getItem(draftKey) || '')
watch(draft, (v) => { if (v) sessionStorage.setItem(draftKey, v); else sessionStorage.removeItem(draftKey) })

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
  input.scrollIntoView({ behavior: 'smooth', block: 'center' })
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
  <div ref="root">
    <div role="tablist" aria-label="學習工具" class="flex overflow-x-auto border-b border-[#E5E7EB] [scrollbar-width:none]">
      <button v-for="t in tabs" :key="t.value" type="button" role="tab" :aria-selected="active === t.value"
        class="relative min-h-11 shrink-0 px-4 text-[14px] transition-colors duration-150 md:px-5"
        :class="active === t.value ? 'font-bold text-[#1B3A5C]' : 'font-medium text-[#666] hover:text-[#222]'" @click="active = t.value">
        {{ t.label }}<span v-if="t.count" class="ml-1.5 rounded-full bg-[#EEF2F7] px-1.5 py-px text-[11px] font-semibold text-[#1B3A5C]">{{ t.count }}</span>
        <span v-if="active === t.value" class="absolute inset-x-0 bottom-0 h-[2px] bg-[#1B3A5C]"></span>
      </button>
    </div>

    <!-- 課堂筆記 -->
    <div v-if="active === 'notes'" role="tabpanel" class="flex flex-col gap-4 py-5">
      <p class="flex items-center gap-2 text-[13px] text-[#666]"><span class="grid size-6 place-items-center rounded-[5px] bg-[#1B3A5C] text-[12px]" aria-hidden="true">📖</span><b class="text-[#1B3A5C]">課堂筆記</b>· 僅限本課程章節</p>

      <form v-if="owned" class="rounded-xl border border-dashed border-[#C9CED6] bg-[#FAFBFC] p-3" @submit.prevent="addNote">
        <textarea v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="輸入筆記" placeholder="記下這個章節的重點，或按播放器筆記按鈕新增時間軸筆記…" class="field"
          @input="onInput" @keydown.ctrl.enter="addNote" @keydown.meta.enter="addNote"></textarea>
        <div class="mt-2 flex items-center justify-between gap-3">
          <span class="text-[12px] text-[#666]">記在 <b class="font-mono text-[#1B3A5C]">{{ formatDuration(noteTime) }}</b><span class="max-sm:hidden"> · ⌘ / Ctrl + Enter 快速儲存</span></span>
          <button class="btn !py-2" :disabled="!draft.trim()">儲存筆記</button>
        </div>
      </form>
      <p v-else class="rounded-xl bg-[#F8F9FA] px-4 py-3 text-[13px] text-[#555]">加入課程後，就能在任何時間點記筆記。</p>

      <TransitionGroup name="list" tag="div" class="relative flex flex-col gap-3">
        <NoteItem v-for="n in notes" :key="n.id" :note="n" in-player @jump="emit('jump', $event)" />
      </TransitionGroup>
      <p v-if="owned && !notes.length" class="py-4 text-center text-[13px] text-[#666]">尚未新增課堂筆記，開始記錄吧！</p>
    </div>

    <!-- 討論Q&A -->
    <div v-else-if="active === 'qa'" role="tabpanel" class="py-5">
      <QuestionPanel v-model:prefill="question" :course-id="course.id" :lesson-no="lesson.no" :can-ask="owned" />
    </div>

    <!-- 本章附件 -->
    <div v-else role="tabpanel" class="flex flex-col gap-3 py-5">
      <section v-if="handout" class="rounded-xl border border-[#E5E7EB] bg-[#FAFBFC] p-4 md:p-5">
        <h3 class="text-[14px] font-bold text-[#111]">📄 {{ lesson.label }} 講義重點</h3>
        <ul class="mt-3 flex flex-col gap-2 text-[14px] leading-6 text-[#333]">
          <li v-for="p in handout.points" :key="p" class="flex gap-2.5"><i class="fa-solid fa-check mt-1.5 text-[11px] text-[#1A5C3A]"></i>{{ p }}</li>
        </ul>
        <pre v-if="handout.code" class="mt-4 overflow-x-auto rounded-xl bg-[#0D2238] p-4 text-[12px] leading-5 text-[#DCE7F3]"><code>{{ handout.code }}</code></pre>
        <p class="mt-4 rounded-xl bg-[#EEF2F7] px-4 py-3 text-[13px] leading-[21px] text-[#1B3A5C]"><b>動手練習：</b>{{ handout.practice }}</p>
      </section>
      <p v-else class="rounded-xl bg-[#F8F9FA] px-4 py-3 text-[13px] text-[#555]">這一章沒有講義，下面是整門課共用的檔案。</p>
      <ul class="flex flex-col gap-3">
        <li v-for="f in files" :key="f.name" class="flex items-center gap-3 rounded-xl border border-[#E9ECF0] bg-white px-4 py-3 transition-colors duration-150 hover:border-[#C9CED6]">
          <span class="text-[18px]" aria-hidden="true">{{ f.icon }}</span>
          <span class="min-w-0 flex-1"><b class="block text-[13px] text-[#222]">{{ f.name }}</b><span class="text-[12px] text-[#666]">{{ f.desc }} · {{ f.size }}</span></span>
          <button type="button" class="btn btn-ghost !py-2" :aria-label="`下載 ${f.name}`" @click="download(f)">下載</button>
        </li>
      </ul>
    </div>
  </div>
</template>
