<script setup>
import { computed, ref, watch } from 'vue'
import CatArt from '../common/CatArt.vue'
import NoteItem from '../common/NoteItem.vue'
import { getLessons } from '../../data/curriculum.js'
import { useNotesStore } from '../../stores/notes.js'

/** 本課筆記：平常顯示最近的兩則，展開後每頁五則 */
const props = defineProps({
  courseId: { type: Number, required: true },
  /* 放在頁首下拉選單時一開始就展開，也不需要外框 */
  menu: { type: Boolean, default: false }
})
const PAGE_SIZE = 5
const store = useNotesStore()

const notes = computed(() => store.forCourse(props.courseId))
const lessons = computed(() => new Map(getLessons(props.courseId).map((l) => [l.no, l])))
const caption = (n) => { const l = lessons.value.get(n.lessonNo); return l ? `章節 ${l.label} ${l.title}` : '' }

const expanded = ref(props.menu)
const page = ref(0)
const pages = computed(() => Math.max(1, Math.ceil(notes.value.length / PAGE_SIZE)))
const recent = computed(() => [...notes.value].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 2))
const shown = computed(() => (expanded.value ? notes.value.slice(page.value * PAGE_SIZE, (page.value + 1) * PAGE_SIZE) : recent.value))
watch(pages, (n) => { page.value = Math.min(page.value, n - 1) })

function toggle() {
  expanded.value = !expanded.value
  page.value = 0
}
</script>

<template>
  <section aria-label="本課筆記" :class="!menu && 'panel min-w-0'">
    <div class="flex items-center justify-between" :class="menu && 'px-5 pt-4'">
      <h2 class="panel-title flex items-center gap-2">本課筆記<span v-if="notes.length" class="rounded-full bg-brand-soft px-2.5 py-1 text-[13px] leading-none text-brand-deep">{{ notes.length }} 則</span></h2>
      <button v-if="!menu && notes.length > 2" type="button" :aria-expanded="expanded" class="dot-link" @click="toggle">{{ expanded ? '收合' : '展開' }}</button>
      <slot name="action" />
    </div>

    <div :class="menu ? 'max-h-[400px] overflow-y-auto px-5 py-3' : 'mt-4'">
      <TransitionGroup name="list" tag="div" class="relative grid gap-2">
        <NoteItem v-for="n in shown" :key="n.id" :note="n" :caption="caption(n)" />
      </TransitionGroup>
      <div v-if="!notes.length" class="pb-4 text-center">
        <CatArt pose="jam" class="mx-auto mb-3 w-[150px]" />
        <p class="text-[15px] leading-[1.6] text-body">還沒有筆記。<br />上課時按下播放器的筆記鈕，會自動記住時間點。</p>
      </div>
    </div>

    <div v-if="expanded && pages > 1" class="flex items-center justify-between" :class="menu ? 'px-4 pb-3' : 'mt-3'">
      <button type="button" :disabled="page === 0" class="btn btn-ghost btn-sm" @click="page--">上一頁</button>
      <span class="text-[14px] text-mute">{{ page + 1 }} / {{ pages }}</span>
      <button type="button" :disabled="page >= pages - 1" class="btn btn-ghost btn-sm" @click="page++">下一頁</button>
    </div>
  </section>
</template>
