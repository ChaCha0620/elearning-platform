<script setup>
import { computed, ref } from 'vue'
import NoteItem from '../components/common/NoteItem.vue'
import StationCode from '../components/common/StationCode.vue'
import { useToast } from '../composables/useToast.js'
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { useNotesStore } from '../stores/notes.js'
import { downloadFile } from '../utils/format.js'
import { notesToMarkdown } from '../utils/notesExport.js'

const store = useNotesStore()
const { toast } = useToast()
const keyword = ref('')
const courseId = ref(null)

/* 依課程、章節分組 */
const groups = computed(() =>
  [...new Set(store.items.map((n) => n.courseId))].map((id) => {
    const lessons = getLessons(id)
    const notes = store.forCourse(id)
    return {
      id, title: getCourse(id).title, count: notes.length,
      chapters: [...new Set(notes.map((n) => n.lessonNo))].map((no) => {
        const lesson = lessons.find((l) => l.no === no)
        return { no, name: `${lesson.label} ${lesson.title}`, notes: notes.filter((n) => n.lessonNo === no) }
      })
    }
  }))

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return groups.value
    .filter((g) => !courseId.value || g.id === courseId.value)
    .map((g) => ({
      ...g,
      chapters: g.chapters
        .map((c) => ({ ...c, notes: c.notes.filter((n) => !q || n.text.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) }))
        .filter((c) => c.notes.length)
    }))
    .filter((g) => g.chapters.length)
})
const shown = computed(() => filtered.value.reduce((s, g) => s + g.chapters.reduce((x, c) => x + c.notes.length, 0), 0))

function exportNotes() {
  downloadFile('學易點-筆記.md', notesToMarkdown(filtered.value))
  toast(`已匯出 ${shown.value} 則筆記`)
}
</script>

<template>
  <div>
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">筆記總覽</h1>
        <p class="page-desc">{{ store.items.length ? `${groups.length} 門課、${store.items.length} 則筆記，點時間會回到影片當時的位置。` : '點時間會回到影片當時的位置。' }}</p>
      </div>
      <button v-if="shown" type="button" class="btn btn-ghost" @click="exportNotes">匯出 Markdown</button>
    </header>

    <div v-if="store.items.length" class="mt-6 flex flex-col gap-3 sm:flex-row">
      <input v-model="keyword" type="search" placeholder="搜尋筆記內容或章節名稱" aria-label="搜尋筆記" class="field flex-1" />
      <select v-model="courseId" aria-label="篩選課程" class="field sm:!w-[260px]">
        <option :value="null">全部課程</option>
        <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.title }}</option>
      </select>
    </div>

    <section v-for="g in filtered" :key="g.id" class="mt-10">
      <h2 class="flex items-center gap-3 border-b border-line pb-3 text-h3"><StationCode :course-id="g.id" /><router-link :to="{ name: 'courseDetail', params: { id: g.id } }" class="hover:underline">{{ g.title }}</router-link></h2>
      <div v-for="c in g.chapters" :key="c.no" class="grid gap-x-8 border-b border-line py-3 md:grid-cols-[200px_minmax(0,1fr)]">
        <h3 class="pt-3 font-sans text-ui text-ink-2">{{ c.name }}</h3>
        <TransitionGroup name="list" tag="div" class="relative divide-y divide-line"><NoteItem v-for="n in c.notes" :key="n.id" :note="n" /></TransitionGroup>
      </div>
    </section>

    <div v-if="!filtered.length" class="empty mt-8">
      <h2 class="text-h3">{{ store.items.length ? '找不到符合的筆記' : '還沒有筆記' }}</h2>
      <p class="mt-1 text-ink-2">{{ store.items.length ? '換個關鍵字，或改看全部課程。' : '上課時在影片下方輸入，就會記下當時的時間點。' }}</p>
      <button v-if="store.items.length" type="button" class="btn btn-ghost mt-6" @click="keyword = ''; courseId = null">清除篩選</button>
    </div>
  </div>
</template>
