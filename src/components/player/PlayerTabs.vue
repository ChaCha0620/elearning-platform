<script setup>
import { computed, ref, watch } from 'vue'
import NoteItem from '../common/NoteItem.vue'
import QuestionPanel from '../common/QuestionPanel.vue'
import { useToast } from '../../composables/useToast.js'
import { formatDuration } from '../../data/curriculum.js'
import { getHandout } from '../../data/lessonHandouts.js'
import { useAuthStore } from '../../stores/auth.js'
import { NOTE_MAX, useNotesStore } from '../../stores/notes.js'
import { downloadFile } from '../../utils/format.js'
import { notesToMarkdown } from '../../utils/notesExport.js'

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
const { toast } = useToast()

const handout = computed(() => getHandout(props.course.id, props.lesson.no))
/* 沒有講義的課不顯示空的分頁 */
const tabs = computed(() => [
  ...(handout.value ? [{ value: 'handout', label: '重點講義' }] : []),
  { value: 'notes', label: `筆記 ${courseNotes.value.length || ''}` },
  { value: 'qa', label: '討論區' },
  { value: 'files', label: '下載' }
])
const active = ref(handout.value ? 'handout' : props.owned ? 'notes' : 'qa')

/* 換到沒有講義的章節時，不停在空分頁 */
watch(handout, (h) => { if (!h && active.value === 'handout') active.value = props.owned ? 'notes' : 'qa' })

/* ── 筆記 ── */
/* 還沒儲存的字暫存在這個分頁，重新整理或不小心離開都還在 */
const draftKey = `xyd-note-${useAuthStore().userId}-${props.course.id}`
const draft = ref(sessionStorage.getItem(draftKey) || '')
watch(draft, (v) => { if (v) sessionStorage.setItem(draftKey, v); else sessionStorage.removeItem(draftKey) })
const scope = ref('lesson')
const courseNotes = computed(() => store.forCourse(props.course.id))
const notes = computed(() => (scope.value === 'lesson' ? courseNotes.value.filter((n) => n.lessonNo === props.lesson.no) : courseNotes.value))
const lessons = computed(() => props.modules.flatMap((m) => m.lessons))
const labelOf = (no) => lessons.value.find((l) => l.no === no)?.label

/* 時間點取開始輸入的那一刻，打字期間影片繼續播也不會跑掉 */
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

/* ── 下載：都由目前的資料即時產生 ── */
function handoutMarkdown(l, h) {
  return [`## ${l.label} ${l.title}`, h.points.map((p) => `- ${p}`).join('\n'), h.code && '```js\n' + h.code + '\n```', `**練習**：${h.practice}`].filter(Boolean).join('\n\n')
}
const files = computed(() => {
  const { id, title } = props.course
  const written = lessons.value.map((l) => [l, getHandout(id, l.no)]).filter(([, h]) => h)
  return [
    {
      name: '課程大綱.md', desc: `${props.modules.length} 個單元、${lessons.value.length} 個章節`,
      build: () => `# ${title}\n\n` + props.modules.map((m) => `## 單元 ${m.index}：${m.title}\n\n` + m.lessons.map((l) => `- [${l.status === 'done' ? 'x' : ' '}] ${l.label} ${l.title}（${l.duration}）`).join('\n')).join('\n\n') + '\n'
    },
    written.length && {
      name: '完整講義.md', desc: `${written.length} 章重點、範例程式與練習`,
      build: () => `# ${title} 講義\n\n` + written.map(([l, h]) => handoutMarkdown(l, h)).join('\n\n') + '\n'
    },
    courseNotes.value.length && {
      name: '我的筆記.md', desc: `${courseNotes.value.length} 則筆記`,
      build: () => notesToMarkdown([{
        title, chapters: [...new Set(courseNotes.value.map((n) => n.lessonNo))].map((no) => {
          const l = lessons.value.find((x) => x.no === no)
          return { name: `${l.label} ${l.title}`, notes: courseNotes.value.filter((n) => n.lessonNo === no) }
        })
      }])
    }
  ].filter(Boolean)
})
function download(file) {
  downloadFile(`${props.course.title.replace(/[\\/:*?"<>|]/g, '-')}-${file.name}`, file.build())
  toast(`已下載${file.name}`)
}
</script>

<template>
  <div>
    <div role="tablist" aria-label="學習工具" class="flex gap-7 overflow-x-auto border-b border-line [scrollbar-width:none]">
      <button v-for="t in tabs" :key="t.value" type="button" role="tab" :aria-selected="active === t.value" class="tab" @click="active = t.value">{{ t.label }}</button>
    </div>

    <Transition name="page" mode="out-in">
      <!-- 重點講義 -->
      <div v-if="active === 'handout'" key="handout" class="py-5">
        <template v-if="handout">
          <h2 class="text-lead">這一章的重點</h2>
          <ul class="mt-3 max-w-[44em] space-y-2">
            <li v-for="p in handout.points" :key="p" class="flex gap-3"><i class="fa-solid fa-check mt-1.5 text-note"></i>{{ p }}</li>
          </ul>
          <pre v-if="handout.code" class="on-ink mt-5 overflow-x-auto rounded-xl bg-ink p-5 text-note leading-[1.7] text-white"><code>{{ handout.code }}</code></pre>
          <p class="mt-5 rounded-xl bg-sun-soft px-5 py-4"><b>動手練習：</b>{{ handout.practice }}</p>
        </template>
      </div>

      <!-- 筆記 -->
      <div v-else-if="active === 'notes'" key="notes" class="flex flex-col gap-4 py-5">
        <form v-if="owned" @submit.prevent="addNote">
          <textarea v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="輸入筆記" placeholder="記下這一刻的重點" class="field"
            @input="onInput" @keydown.ctrl.enter="addNote" @keydown.meta.enter="addNote"></textarea>
          <div class="mt-2 flex items-center justify-between gap-3">
            <span class="text-note text-ink-2">記在 <b class="tabular-nums text-ink">{{ formatDuration(noteTime) }}</b><span class="hidden [@media(hover:hover)]:inline">・Ctrl / ⌘ + Enter 儲存</span></span>
            <button class="btn" :disabled="!draft.trim()">儲存筆記</button>
          </div>
        </form>
        <p v-else class="text-ink-2">購買課程後即可記筆記。</p>
        <div v-if="courseNotes.length" class="flex gap-2">
          <button v-for="s in [{ v: 'lesson', l: '這一章' }, { v: 'course', l: '整門課' }]" :key="s.v" :aria-pressed="scope === s.v"
            type="button" class="chip" @click="scope = s.v">{{ s.l }}</button>
        </div>
        <TransitionGroup name="list" tag="div" class="relative divide-y divide-line">
          <NoteItem v-for="n in notes" :key="n.id" :note="n" inPlayer :caption="scope === 'course' ? `章節 ${labelOf(n.lessonNo)}` : ''" @jump="emit('jump', $event)" />
        </TransitionGroup>
        <p v-if="owned && !notes.length" class="text-ink-2">這一章還沒有筆記</p>
      </div>

      <div v-else-if="active === 'qa'" key="qa" class="py-5">
        <QuestionPanel :courseId="course.id" :lessonNo="lesson.no" :canAsk="owned" />
      </div>

      <ul v-else key="files" class="divide-y divide-line py-2">
        <li v-for="f in files" :key="f.name" class="flex items-center gap-4 py-4">
          <span class="min-w-0 flex-1"><b class="block text-ui text-ink">{{ f.name }}</b><span class="text-note text-ink-2">{{ f.desc }}</span></span>
          <button class="btn btn-ghost" @click="download(f)">下載</button>
        </li>
      </ul>
    </Transition>
  </div>
</template>
