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

defineExpose({ show: (tab) => { active.value = tab } })
</script>

<template>
  <div>
    <div role="tablist" class="flex gap-1 overflow-x-auto border-b border-[#E5E7EB]">
      <button v-for="t in tabs" :key="t.value" role="tab" :aria-selected="active === t.value"
        class="relative shrink-0 px-4 py-3 text-[14px] transition-colors duration-150"
        :class="active === t.value ? 'font-bold text-[#1B3A5C]' : 'font-medium text-[#666] hover:text-[#222]'" @click="active = t.value">
        {{ t.label }}
        <span v-if="active === t.value" class="absolute inset-x-0 bottom-0 h-[2px] bg-[#1B3A5C]"></span>
      </button>
    </div>

    <Transition name="page" mode="out-in">
      <!-- 重點講義 -->
      <div v-if="active === 'handout'" key="handout" class="py-5">
        <template v-if="handout">
          <h3 class="text-[15px] font-bold text-[#111]">這一章的重點</h3>
          <ul class="mt-3 flex flex-col gap-2 text-[14px] leading-6 text-[#333]">
            <li v-for="p in handout.points" :key="p" class="flex gap-2"><i class="fa-solid fa-check mt-1.5 text-[11px] text-[#1A5C3A]"></i>{{ p }}</li>
          </ul>
          <pre v-if="handout.code" class="mt-4 overflow-x-auto rounded-xl bg-[#0D2238] p-4 text-[12px] leading-5 text-[#DCE7F3]"><code>{{ handout.code }}</code></pre>
          <p class="mt-4 rounded-xl bg-[#EEF2F7] px-4 py-3 text-[13px] leading-5 text-[#1B3A5C]"><b>動手練習：</b>{{ handout.practice }}</p>
        </template>
      </div>

      <!-- 筆記 -->
      <div v-else-if="active === 'notes'" key="notes" class="flex flex-col gap-4 py-5">
        <form v-if="owned" @submit.prevent="addNote">
          <textarea v-model="draft" rows="3" :maxlength="NOTE_MAX" aria-label="輸入筆記" placeholder="記下這一刻的重點" class="field"
            @input="onInput" @keydown.ctrl.enter="addNote" @keydown.meta.enter="addNote"></textarea>
          <div class="mt-2 flex items-center justify-between gap-3">
            <span class="text-[12px] text-[#666]">記在 <b class="font-mono text-[#1B3A5C]">{{ formatDuration(noteTime) }}</b><span class="hidden [@media(hover:hover)]:inline"> · Ctrl / ⌘ + Enter 儲存</span></span>
            <button class="btn !py-2" :disabled="!draft.trim()">儲存筆記</button>
          </div>
        </form>
        <p v-else class="rounded-xl bg-[#F8F9FA] px-4 py-3 text-[13px] text-[#555]">購買課程後即可記筆記。</p>
        <div v-if="courseNotes.length" class="flex gap-2 text-[12px]">
          <button v-for="s in [{ v: 'lesson', l: '這一章' }, { v: 'course', l: '整門課' }]" :key="s.v" :aria-pressed="scope === s.v"
            class="rounded-full px-3 py-1 font-semibold" :class="scope === s.v ? 'bg-[#1B3A5C] text-white' : 'bg-[#EEF2F7] text-[#555]'" @click="scope = s.v">{{ s.l }}</button>
        </div>
        <TransitionGroup name="list" tag="div" class="relative flex flex-col gap-2">
          <NoteItem v-for="n in notes" :key="n.id" :note="n" inPlayer :caption="scope === 'course' ? `章節 ${labelOf(n.lessonNo)}` : ''" @jump="emit('jump', $event)" />
        </TransitionGroup>
        <p v-if="owned && !notes.length" class="py-4 text-center text-[13px] text-[#666]">這一章還沒有筆記</p>
      </div>

      <div v-else-if="active === 'qa'" key="qa" class="py-5">
        <QuestionPanel :courseId="course.id" :lessonNo="lesson.no" :canAsk="owned" />
      </div>

      <ul v-else key="files" class="flex flex-col gap-3 py-5">
        <li v-for="f in files" :key="f.name" class="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3">
          <i class="fa-regular fa-file-lines text-[18px] text-[#3672B5]"></i>
          <span class="min-w-0 flex-1"><b class="block text-[13px] text-[#222]">{{ f.name }}</b><span class="text-[12px] text-[#666]">{{ f.desc }}</span></span>
          <button class="btn btn-ghost !py-2" @click="download(f)">下載</button>
        </li>
      </ul>
    </Transition>
  </div>
</template>
