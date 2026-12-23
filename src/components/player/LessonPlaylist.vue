<script setup>
import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps({
  progressPercent: { type: Number, default: 0 },
  /** 正在播放的章節流水號 */
  activeNo: { type: Number, default: 0 },
  sections: {
    type: Array,
    default: () => []
    /* section: { title, completedCount, totalCount, lessons: [{ no, label, title, duration, status: 'done'|'current'|'locked' }] } */
  }
})

const emit = defineEmits(['select'])

/* 手機先收起來，影片下面就是筆記；桌機永遠展開 */
const open = ref(false)
const current = computed(() => props.sections.flatMap((s) => s.lessons).find((l) => l.no === props.activeNo))
const count = computed(() => props.sections.reduce((n, s) => n + s.totalCount, 0))
function select(no) {
  open.value = false
  emit('select', no)
}

/* 只捲動清單本身，讓目前章節保持在可見範圍 */
const list = ref(null)
watch(() => [props.activeNo, open.value], async () => {
  await nextTick()
  const box = list.value
  const item = box?.querySelector('[aria-current]')
  if (item) box.scrollTop += item.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3
}, { immediate: true, flush: 'post' })
</script>

<template>
  <aside aria-label="章節清單" class="mx-5 overflow-hidden rounded-xl border border-line md:mx-0">
    <button type="button" :aria-expanded="open" class="flex w-full items-center gap-3 px-5 py-3.5 text-left lg:hidden" @click="open = !open">
      <span class="flex-1"><b>章節 {{ current?.label }}</b><span class="ml-2 text-ink-2">共 {{ count }} 章，已完成 {{ progressPercent }}%</span></span>
      <i class="fa-solid fa-chevron-down text-note transition-transform duration-150" :class="open && 'rotate-180'"></i>
    </button>
    <div class="hidden items-center gap-4 border-b border-line px-5 py-4 lg:flex">
      <span class="bar flex-1"><span :style="{ width: progressPercent + '%' }"></span></span><b class="tabular-nums">{{ progressPercent }}%</b>
    </div>
    <div ref="list" class="max-h-[60vh] overflow-y-auto border-line pb-3 max-lg:border-t lg:block lg:max-h-[calc(100vh-220px)]" :class="!open && 'hidden'">
      <section v-for="(section, si) in sections" :key="si">
        <h2 class="sticky top-0 z-10 flex justify-between gap-3 bg-white px-5 pb-1.5 pt-4 text-ui">{{ section.title }}<span class="font-sans text-note font-normal text-ink-3">{{ section.completedCount }}/{{ section.totalCount }}</span></h2>
        <ul>
          <li v-for="lesson in section.lessons" :key="lesson.no">
            <button type="button" class="lesson" :disabled="lesson.status === 'locked'" :aria-current="lesson.no === activeNo ? 'true' : undefined"
              :title="lesson.status === 'locked' ? '完成前面的章節後解鎖' : ''" @click="select(lesson.no)">
              <span class="dot" :class="lesson.status" aria-hidden="true"></span>
              <span class="min-w-0 flex-1">{{ lesson.label }} {{ lesson.title }}<span v-if="lesson.status === 'done'" class="sr-only">（已完成）</span></span>
              <span class="shrink-0 text-note font-normal tabular-nums text-ink-3">{{ lesson.duration }}</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
  </aside>
</template>

<style scoped>
.lesson { position: relative; display: flex; width: 100%; min-height: 44px; align-items: center; gap: 12px; padding: 8px 20px; text-align: left; transition: background-color .15s; }
.lesson:hover:not(:disabled) { background: var(--color-paper); }
.lesson:disabled { cursor: not-allowed; color: var(--color-ink-3); }
.lesson[aria-current] { background: var(--color-sun-soft); font-weight: 700; }
.lesson::before { content: ''; position: absolute; left: 25px; top: 0; bottom: 0; width: 4px; background: var(--color-line); }
li:first-child .lesson::before { top: 50%; }
li:last-child .lesson::before { bottom: 50%; }
.dot { position: relative; flex-shrink: 0; width: 14px; height: 14px; border: 3px solid var(--color-line-2); border-radius: 50%; background: #fff; }
.dot.done { border-color: var(--line); background: var(--line); }
.dot.current, .dot.preview { border-color: var(--line); }
.lesson[aria-current] .dot { border-color: var(--color-ink); background: var(--color-sun); }
</style>
