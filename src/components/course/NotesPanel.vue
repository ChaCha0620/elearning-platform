<script setup>
import { computed, ref, watch } from 'vue'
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
  <section aria-label="本課筆記" :class="!menu && 'min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-[22px]'">
    <div class="flex items-center justify-between" :class="menu && 'border-b border-[#F0F2F5] px-5 py-4'">
      <div class="flex items-center gap-2">
        <span class="inline-grid size-6 place-items-center rounded-[5px] bg-[#1B3A5C] text-[12px]" aria-hidden="true">📖</span>
        <h2 class="text-[14px] font-bold tracking-[0.4px] text-[#1B3A5C]">本課筆記</h2>
        <span v-if="notes.length" class="rounded-full bg-[#EEF2F7] px-2 py-0.5 text-[12px] font-semibold text-[#1B3A5C]">{{ notes.length }} 則</span>
      </div>
      <button v-if="!menu && notes.length > 2" type="button" :aria-expanded="expanded" class="min-h-9 text-[13px] font-medium text-[#1B3A5C] transition-colors hover:text-[#2563EB]" @click="toggle">{{ expanded ? '收合筆記 ↑' : '展開本課筆記 →' }}</button>
      <slot name="action" />
    </div>

    <div :class="menu ? 'max-h-[400px] overflow-y-auto px-5 py-3' : 'mt-3.5'">
      <TransitionGroup name="list" tag="div" class="relative flex flex-col gap-2">
        <NoteItem v-for="n in shown" :key="n.id" :note="n" :caption="caption(n)" />
      </TransitionGroup>
      <p v-if="!notes.length" class="py-6 text-center text-[13px] leading-[21px] text-[#666]">還沒有筆記。<br />上課時按下播放器的筆記鈕，會自動記住時間點。</p>
    </div>

    <div v-if="expanded && pages > 1" class="flex items-center justify-between border-t border-[#F0F2F5]" :class="menu ? 'px-5 py-2' : 'mt-3 pt-2'">
      <button type="button" :disabled="page === 0" class="min-h-9 rounded-md px-3 text-[13px] font-medium text-[#1B3A5C] transition-colors hover:bg-[#EEF2F7] disabled:cursor-not-allowed disabled:text-[#B5BAC2] disabled:hover:bg-transparent" @click="page--">← 上一頁</button>
      <span class="text-[12px] text-[#666]">{{ page + 1 }} / {{ pages }}</span>
      <button type="button" :disabled="page >= pages - 1" class="min-h-9 rounded-md px-3 text-[13px] font-medium text-[#1B3A5C] transition-colors hover:bg-[#EEF2F7] disabled:cursor-not-allowed disabled:text-[#B5BAC2] disabled:hover:bg-transparent" @click="page++">下一頁 →</button>
    </div>
  </section>
</template>
