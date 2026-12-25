<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import DotTrack from '../common/DotTrack.vue'

const props = defineProps({
  courseTitle: { type: String, default: '' },
  /** 還沒擁有課程（試看）時傳 null，不顯示進度 */
  progressPercent: { type: Number, default: null },
  /** 正在播放的章節流水號 */
  activeNo: { type: Number, default: 0 },
  /** [{ title, completedCount, totalCount, lessons: [{ no, label, title, duration, status }] }] */
  sections: { type: Array, default: () => [] }
})
const emit = defineEmits(['select', 'locked'])

/* 手機先收起來，影片下面就是筆記；桌機永遠展開 */
const open = ref(false)
const current = computed(() => props.sections.flatMap((s) => s.lessons).find((l) => l.no === props.activeNo))
const total = computed(() => props.sections.reduce((n, s) => n + s.totalCount, 0))

function select(lesson) {
  if (lesson.status === 'locked') return emit('locked', lesson)
  open.value = false
  emit('select', lesson.no)
}

/* 只捲動清單本身：單元名稱固定在上面，接著是前一章和目前這一章 */
const list = ref(null)
watch(() => [props.activeNo, open.value], async () => {
  await nextTick()
  const box = list.value
  const item = box?.querySelector('[aria-current]')?.closest('li')
  if (!item) return
  const first = item.previousElementSibling || item
  box.scrollTop += first.getBoundingClientRect().top - box.getBoundingClientRect().top - item.closest('section').firstElementChild.offsetHeight
}, { immediate: true, flush: 'post' })
</script>

<template>
  <aside aria-label="課程章節" class="rounded-[24px] bg-white shadow-sm lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100vh-112px)] lg:flex-col lg:self-start">
    <div class="px-5 pb-4 pt-5">
      <h2 class="font-display text-[18px] leading-[1.45] text-ink max-lg:hidden">{{ courseTitle }}</h2>
      <button type="button" :aria-expanded="open" class="flex min-h-11 w-full items-center gap-3 text-left lg:hidden" @click="open = !open">
        <span class="min-w-0 flex-1"><span class="block text-[13px] text-mute">第 {{ activeNo }} / {{ total }} 章</span><b class="block truncate font-display text-[16px] font-normal text-ink">{{ current?.label }} {{ current?.title }}</b></span>
        <span class="btn btn-soft btn-sm shrink-0">{{ open ? '收合' : '換章節' }}<AppIcon name="caret-down" class="transition-transform duration-300" :class="open && 'rotate-180'" /></span>
      </button>
      <div v-if="progressPercent !== null" class="mt-3">
        <DotTrack :groups="sections.map((s) => ({ total: s.totalCount, done: s.completedCount }))" :size="8" />
        <p class="mt-1.5 text-[14px] text-body">已完成 <b class="font-display font-normal text-ink">{{ progressPercent }}%</b></p>
      </div>
    </div>

    <div ref="list" class="min-h-0 overflow-y-auto px-2 pb-3 [scrollbar-width:thin] max-lg:max-h-[60vh] lg:block" :class="!open && 'hidden'">
      <section v-for="section in sections" :key="section.title">
        <h3 class="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white px-3 py-2.5 text-[15px] text-ink">{{ section.title }}<span class="shrink-0 text-[13px] text-mute">{{ progressPercent === null ? `${section.totalCount} 章` : `${section.completedCount}/${section.totalCount}` }}</span></h3>
        <ul>
          <li v-for="(lesson, i) in section.lessons" :key="lesson.no">
            <button type="button" :aria-current="lesson.no === activeNo ? 'true' : undefined" :aria-disabled="lesson.status === 'locked'"
              class="relative flex min-h-[52px] w-full items-center gap-3 rounded-[16px] px-3 py-2 text-left transition-colors duration-150" :class="lesson.no === activeNo ? 'bg-brand-soft' : lesson.status !== 'locked' && 'hover:bg-page'" @click="select(lesson)">
              <span v-if="i < section.lessons.length - 1" aria-hidden="true" class="absolute left-[21px] top-1/2 h-full border-l-[3px]" :class="lesson.status === 'done' ? 'border-ok' : 'border-dotted border-line-strong'"></span>
              <span class="relative z-[1] grid size-[21px] shrink-0 place-items-center rounded-full text-[10px]" :class="lesson.status === 'done' ? 'bg-ok text-white' : lesson.status === 'locked' ? 'bg-white' : lesson.status === 'open' && lesson.no !== activeNo ? 'bg-brand-soft text-brand-deep' : 'bg-brand text-white'">
                <AppIcon v-if="lesson.status === 'done'" name="check" /><span v-else-if="lesson.status === 'locked'" class="size-2 rounded-full bg-line-strong"></span><AppIcon v-else name="play-fill" />
              </span>
              <span class="min-w-0 flex-1 text-[14px] leading-[1.45]" :class="lesson.no === activeNo ? 'font-semibold text-ink' : lesson.status === 'locked' ? 'text-mute' : 'text-body'"><span class="mr-1.5 text-[13px] text-mute">{{ lesson.label }}</span>{{ lesson.title }}<span v-if="lesson.status === 'done'" class="sr-only">（已完成）</span><span v-else-if="lesson.status === 'locked'" class="sr-only">（加入課程後就能看）</span></span>
              <span class="shrink-0 text-[13px] text-mute">{{ lesson.duration }}</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
  </aside>
</template>
