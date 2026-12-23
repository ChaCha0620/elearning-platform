<script setup>
import { computed, ref } from 'vue'
import NoteItem from '../components/common/NoteItem.vue'
import { useToast } from '../composables/useToast.js'
import { getCourse } from '../data/courses.js'
import { getCourseLook } from '../data/courseExtras.js'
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
      id, title: getCourse(id).title, ...getCourseLook(id), count: notes.length,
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
const stats = computed(() => [
  { value: groups.value.length, label: '門課程' },
  { value: store.items.length, label: '則筆記' },
  { value: groups.value.reduce((s, g) => s + g.chapters.length, 0), label: '個章節' }
])

function exportNotes() {
  downloadFile('學易點-筆記.md', notesToMarkdown(filtered.value))
  toast(`已匯出 ${shown.value} 則筆記`)
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">筆記總覽</h1>
        <p class="page-desc">點筆記會回到影片當時的位置</p>
      </div>
      <button v-if="shown" class="btn btn-ghost" @click="exportNotes"><i class="fa-solid fa-download"></i>匯出 Markdown</button>
    </header>

    <div class="grid grid-cols-3 gap-3">
      <div v-for="s in stats" :key="s.label" class="rounded-[14px] border border-[#E5E7EB] bg-white px-4 py-4 text-center">
        <p class="text-[22px] font-black text-[#1B3A5C]">{{ s.value }}</p>
        <p class="text-[12px] text-[#666]">{{ s.label }}</p>
      </div>
    </div>

    <div v-if="store.items.length" class="flex flex-col gap-3 sm:flex-row">
      <input v-model="keyword" type="search" placeholder="搜尋筆記內容或章節名稱" aria-label="搜尋筆記" class="field flex-1" />
      <select v-model="courseId" aria-label="篩選課程" class="field sm:!w-[260px]">
        <option :value="null">全部課程</option>
        <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.title }}</option>
      </select>
    </div>

    <section v-for="g in filtered" :key="g.id" class="panel">
      <div class="flex items-center gap-3">
        <span class="grid size-9 shrink-0 place-items-center rounded-[10px] text-[18px]" :style="{ backgroundColor: g.color + '18' }">{{ g.icon }}</span>
        <h2 class="min-w-0 flex-1 truncate text-[16px] font-bold text-[#111]">
          <router-link :to="{ name: 'courseDetail', params: { id: g.id } }" class="hover:underline">{{ g.title }}</router-link>
        </h2>
        <span class="shrink-0 text-[12px] text-[#666]">{{ g.count }} 則</span>
      </div>
      <div v-for="c in g.chapters" :key="c.no" class="mt-5">
        <h3 class="mb-2 border-l-2 pl-3 text-[13px] font-bold text-[#333]" :style="{ borderColor: g.color }">{{ c.name }}</h3>
        <TransitionGroup name="list" tag="div" class="relative flex flex-col gap-2">
          <NoteItem v-for="n in c.notes" :key="n.id" :note="n" />
        </TransitionGroup>
      </div>
    </section>

    <div v-if="!filtered.length" class="panel py-16 text-center">
      <p class="text-[15px] font-semibold text-[#333]">{{ store.items.length ? '找不到符合的筆記' : '還沒有筆記' }}</p>
      <p class="mt-1 text-[13px] text-[#666]">{{ store.items.length ? '換個關鍵字，或改看全部課程。' : '上課時在影片下方輸入，就會記下當時的時間點。' }}</p>
      <button v-if="store.items.length" class="btn btn-ghost mt-5" @click="keyword = ''; courseId = null">清除篩選</button>
    </div>
  </div>
</template>
