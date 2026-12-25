<script setup>
import { computed, ref } from 'vue'
import CatArt from '../components/common/CatArt.vue'
import CourseArt from '../components/common/CourseArt.vue'
import NoteItem from '../components/common/NoteItem.vue'
import { useToast } from '../composables/useToast.js'
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { useLearningStore } from '../stores/learning.js'
import { useNotesStore } from '../stores/notes.js'
import { useScheduleStore } from '../stores/schedule.js'
import { withColors } from '../utils/coursePlan.js'
import { downloadFile } from '../utils/format.js'
import { notesToMarkdown } from '../utils/notesExport.js'

const store = useNotesStore()
const learning = useLearningStore()
const schedule = useScheduleStore()
const { toast } = useToast()
const keyword = ref('')
const courseId = ref(null)

/* 依課程、章節分組；排進課表的課沿用課表上的顏色 */
const groups = computed(() =>
  withColors([...new Set(store.items.map((n) => n.courseId))].map((id) => {
    const course = getCourse(id)
    const lessons = getLessons(id)
    const notes = store.forCourse(id)
    return {
      id, title: course.title, color: schedule.plan?.courses.find((c) => c.id === id)?.color,
      progress: learning.enrolledCourse(id)?.progress ?? 0, count: notes.length,
      chapters: [...new Set(notes.map((n) => n.lessonNo))].map((no) => {
        const lesson = lessons.find((l) => l.no === no)
        return { no, name: `${lesson.label} ${lesson.title}`, notes: notes.filter((n) => n.lessonNo === no) }
      })
    }
  })))

const filtering = computed(() => Boolean(keyword.value.trim() || courseId.value))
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

function clear() {
  keyword.value = ''
  courseId.value = null
}
function exportNotes() {
  downloadFile('學易點-筆記.md', notesToMarkdown(filtered.value))
  toast(`已匯出 ${shown.value} 則筆記`)
}
</script>

<template>
  <div class="grid grid-cols-1 gap-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">筆記總覽</h1>
        <p class="page-desc">集中管理所有課程中記下的學習筆記<template v-if="store.items.length">：<span v-for="(s, i) in stats" :key="s.label">{{ i ? '、' : '' }}<b class="font-display font-normal text-ink">{{ s.value }}</b> {{ s.label }}</span>。點擊筆記，跳轉到影片對應時間。</template></p>
      </div>
      <button v-if="shown" type="button" class="btn btn-ghost" @click="exportNotes"><AppIcon name="download-simple" />匯出 Markdown</button>
    </header>

    <template v-if="store.items.length">
      <div class="flex flex-col gap-3 sm:flex-row">
        <div class="relative flex-1">
          <AppIcon name="magnifying-glass" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[19px] text-mute" />
          <input v-model="keyword" type="search" placeholder="搜尋筆記內容或章節名稱…" aria-label="搜尋筆記" class="field pl-12!" />
        </div>
        <select v-model="courseId" aria-label="篩選課程" class="field sm:w-[280px]!">
          <option :value="null">全部課程</option>
          <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.title }}</option>
        </select>
      </div>

      <p v-if="filtering && shown" role="status" class="-my-2 text-[15px] text-body">顯示 {{ shown }} 則筆記<button type="button" class="ml-3 min-h-9 font-semibold text-brand-deep underline-offset-4 hover:underline" @click="clear">清除篩選</button></p>
    </template>

    <section v-for="g in filtered" :key="g.id" class="mb-2 rounded-[28px] bg-white p-3 shadow-sm md:p-4">
      <div class="flex items-center gap-4 pr-2">
        <CourseArt :course="g" kind="thumb" class="h-[64px] w-[102px] shrink-0 rounded-[16px] max-sm:h-[52px] max-sm:w-[80px]" />
        <div class="min-w-0 flex-1">
          <h2 class="text-[18px] leading-[1.4] text-ink"><router-link :to="{ name: 'courseDetail', params: { id: g.id } }" class="py-1 hover:underline">{{ g.title }}</router-link></h2>
          <p class="mt-0.5 text-[14px] text-mute">上到 {{ g.progress }}%</p>
        </div>
        <span class="shrink-0 rounded-full bg-page px-3.5 py-2 font-display text-[14px] leading-none text-ink">{{ g.count }} 則</span>
      </div>

      <div class="mt-3 grid gap-5 rounded-[20px] bg-page p-4 *:min-w-0 md:p-5">
        <div v-for="c in g.chapters" :key="c.no">
          <h3 class="mb-2.5 flex items-center gap-2.5 text-[15px] leading-[1.45] text-ink"><span class="size-2.5 shrink-0 rounded-full" :style="{ background: g.color }"></span>{{ c.name }}</h3>
          <TransitionGroup name="list" tag="div" class="relative grid gap-2.5 *:min-w-0 md:pl-5">
            <NoteItem v-for="n in c.notes" :key="n.id" :note="n" card :color="g.color" />
          </TransitionGroup>
        </div>
      </div>
    </section>

    <section v-if="!filtered.length" class="panel pb-12! text-center">
      <CatArt :pose="store.items.length ? 'huh' : 'jam'" :say="store.items.length ? '蛤？' : ''" class="mx-auto mb-3 w-[230px]" />
      <p class="font-display text-[20px] text-ink">{{ store.items.length ? '找不到符合的筆記' : '還沒有筆記' }}</p>
      <p class="mx-auto mt-1.5 max-w-[420px] text-[15px] leading-[1.65] text-mute">{{ store.items.length ? '試試不同的關鍵字或清除篩選條件' : '上課時按下播放器的筆記鈕，會自動記住時間點，之後點一下就回到那一刻。' }}</p>
      <button v-if="store.items.length" type="button" class="btn btn-ghost mt-6" @click="clear">清除篩選</button>
      <router-link v-else :to="{ name: learning.enrolledIds.length ? 'myCourses' : 'search' }" class="btn btn-primary mt-6">{{ learning.enrolledIds.length ? '去上課' : '去選課' }}</router-link>
    </section>
  </div>
</template>
