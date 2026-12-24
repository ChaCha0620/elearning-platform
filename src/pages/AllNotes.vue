<script setup>
import { computed, ref } from 'vue'
import NoteItem from '../components/common/NoteItem.vue'
import { useToast } from '../composables/useToast.js'
import { getCourse } from '../data/courses.js'
import { getLessons } from '../data/curriculum.js'
import { topicOf } from '../data/domains.js'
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
      id, title: course.title, icon: topicOf(course).icon, color: schedule.currentPlan?.courses.find((c) => c.id === id)?.color,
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
  <div class="flex flex-col gap-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-[12px] font-semibold tracking-[1.1px] text-[#1B3A5C]">✦ 跨課程筆記總整理</p>
        <h1 class="page-title">筆記總覽</h1>
        <p class="page-desc">集中管理所有課程中記下的學習筆記</p>
      </div>
      <button v-if="shown" type="button" class="btn btn-ghost" @click="exportNotes"><i class="fa-solid fa-download"></i>匯出 Markdown</button>
    </header>

    <template v-if="store.items.length">
      <dl class="grid grid-cols-3 gap-3">
        <div v-for="s in stats" :key="s.label" class="flex flex-col-reverse rounded-[14px] border border-[#E5E7EB] bg-white px-4 py-4 text-center">
          <dt class="text-[12px] font-medium text-[#666]">{{ s.label }}</dt>
          <dd class="text-[22px] font-black text-[#1B3A5C]">{{ s.value }}</dd>
        </div>
      </dl>

      <div class="flex flex-col gap-3 sm:flex-row">
        <div class="relative flex-1">
          <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#6E6E6E]"></i>
          <input v-model="keyword" type="search" placeholder="搜尋筆記內容或章節名稱…" aria-label="搜尋筆記" class="field !pl-10" />
        </div>
        <select v-model="courseId" aria-label="篩選課程" class="field sm:!w-[260px]">
          <option :value="null">全部課程</option>
          <option v-for="g in groups" :key="g.id" :value="g.id">{{ g.title }}</option>
        </select>
      </div>

      <p v-if="filtering && shown" role="status" class="-my-2 text-[13px] text-[#666]">顯示 {{ shown }} 則筆記<button type="button" class="ml-2 min-h-9 font-semibold text-[#3672B5] hover:underline" @click="clear">清除篩選</button></p>
    </template>

    <section v-for="g in filtered" :key="g.id" class="mb-4">
      <div class="flex items-center gap-4 rounded-[14px] border border-[#E5E7EB] bg-white px-4 py-4 md:px-5">
        <span class="grid size-9 shrink-0 place-items-center rounded-[10px]" :style="{ backgroundColor: g.color + '18', color: g.color }"><i class="text-[16px]" :class="g.icon"></i></span>
        <div class="min-w-0 flex-1">
          <h2 class="-my-2 truncate py-2 text-[15px] font-bold tracking-[-0.32px] text-[#111]"><router-link :to="{ name: 'courseDetail', params: { id: g.id } }" class="py-2 hover:underline">{{ g.title }}</router-link></h2>
          <p class="mt-1 flex items-center gap-2 text-[12px] text-[#666]">
            <span class="h-[3px] w-20 overflow-hidden rounded-full bg-[#E5E7EB]"><span class="block h-full rounded-full transition-all duration-500" :style="{ width: g.progress + '%', backgroundColor: g.color }"></span></span>{{ g.progress }}% 完成
          </p>
        </div>
        <span class="shrink-0 rounded-full px-[10px] py-[3px] text-[12px] font-semibold text-white" :style="{ backgroundColor: g.color }">{{ g.count }} 則筆記</span>
      </div>

      <div class="mt-4 flex flex-col gap-6 md:pl-2">
        <div v-for="c in g.chapters" :key="c.no">
          <h3 class="mb-3 flex items-center gap-2 border-l-2 pl-3 text-[13px] font-bold text-[#111]" :style="{ borderColor: g.color }">章節 {{ c.name }}<span class="shrink-0 rounded-full bg-[#ECEFF3] px-2 py-px text-[12px] font-medium text-[#555]">{{ c.notes.length }} 則</span></h3>
          <TransitionGroup name="list" tag="div" class="relative flex flex-col gap-2 md:pl-5">
            <NoteItem v-for="n in c.notes" :key="n.id" :note="n" card :color="g.color" />
          </TransitionGroup>
        </div>
      </div>
    </section>

    <div v-if="!filtered.length" class="flex flex-col items-center gap-2 py-16 text-center">
      <p class="text-[40px] leading-none" aria-hidden="true">📝</p>
      <p class="mt-2 text-[15px] font-semibold text-[#333]">{{ store.items.length ? '找不到符合的筆記' : '還沒有筆記' }}</p>
      <p class="text-[13px] text-[#666]">{{ store.items.length ? '試試不同的關鍵字或清除篩選條件' : '上課時按下播放器的筆記鈕，會自動記住時間點，之後點一下就回到那一刻。' }}</p>
      <button v-if="store.items.length" type="button" class="btn btn-ghost mt-3" @click="clear">清除篩選</button>
      <router-link v-else :to="{ name: learning.enrolledIds.length ? 'myCourses' : 'search' }" class="btn mt-3">{{ learning.enrolledIds.length ? '去上課' : '去選課' }}</router-link>
    </div>
  </div>
</template>
